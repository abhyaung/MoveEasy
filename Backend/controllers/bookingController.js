import { Booking } from '../models/Booking.js';
import { Pricing } from '../models/Pricing.js';
import { Vehicle } from '../models/vehicle.js';
// import { createNotification } from '../controllers/notificationController';
import axios from 'axios';

// Distance is computed with free, key-less, billing-free OpenStreetMap services:
// Nominatim for geocoding (address -> coordinates) and OSRM for driving distance.
// These are community demo servers (light rate limits, fine for a demo); for heavy
// traffic, self-host OSRM/Nominatim or swap in a free-keyed provider.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';
// Nominatim's usage policy requires an identifying User-Agent.
const GEOCODER_USER_AGENT = 'MoveEasy/1.0 (https://abhyaung.github.io/MoveEasy)';

// Geocode a free-text address to { lat, lon }.
const geocode = async (query) => {
    const { data } = await axios.get(NOMINATIM_URL, {
        params: { q: query, format: 'json', limit: 1 },
        headers: { 'User-Agent': GEOCODER_USER_AGENT },
    });
    if (!Array.isArray(data) || data.length === 0) {
        throw new Error(`Could not find location for address: ${query}`);
    }
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
};

// Function to calculate and store distance, returning the pricing document's ID
const calculateAndStoreDistance = async (origin, destination, vehicleType, mode = 'DRIVING') => {
    const formattedOrigin = [origin.Addressline1, origin.Addressline2, origin.city, origin.Zip]
        .filter(Boolean).join(', ');
    const formattedDestination = [destination.DropAddressline1, destination.DropAddressline2, destination.Dropcity, destination.DropZip]
        .filter(Boolean).join(', ');

    // Geocode both endpoints (sequential to respect Nominatim's ~1 req/sec policy).
    const from = await geocode(formattedOrigin);
    const to = await geocode(formattedDestination);

    // Driving distance via OSRM (note: coordinates are in lon,lat order).
    const { data: route } = await axios.get(
        `${OSRM_URL}/${from.lon},${from.lat};${to.lon},${to.lat}`,
        { params: { overview: 'false' } },
    );
    if (route.code !== 'Ok' || !route.routes || route.routes.length === 0) {
        throw new Error('Failed to calculate distance or distance API error');
    }

    const distanceInMiles = Math.max(1, Math.round(route.routes[0].distance / 1609.34));
    const durationText = `${Math.round(route.routes[0].duration / 60)} mins`;

    // Fetch the pricing information from the Vehicle model
    const vehicleData = await Vehicle.findOne({ vehicletype: vehicleType });
    if (!vehicleData) {
        throw new Error('Vehicle type not found');
    }

    const pricing = new Pricing({
        origin: formattedOrigin,
        destination: formattedDestination,
        distance: distanceInMiles, // Save as a numerical value
        duration: durationText,
        mode,
        vehicleType,
        ratePerMile: vehicleData.pricing, // Get the pricing from the Vehicle model
        totalCost: distanceInMiles * vehicleData.pricing, // Calculate the total cost
    });

    await pricing.save();
    return pricing._id;
};

// Function to create a booking
export const createBooking = async (req, res) => {
    try {
        // Extracting data from request
        const { Addressline1, Addressline2, city, Zip, DropAddressline1, DropAddressline2, Dropcity, DropZip, mode, vehicleType, status } = req.body;

        // Calculate distance and store pricing details, getting back the ID of the pricing document
        console.log(vehicleType, 68);
        const pricingId = await calculateAndStoreDistance({ Addressline1, Addressline2, city, Zip }, { DropAddressline1, DropAddressline2, Dropcity, DropZip }, vehicleType, mode);

        const pricingData = await Pricing.findById(pricingId);
        if (!pricingData) {
            throw new Error('Pricing document not found');
        }

        // Create a new booking with the associated pricing document
        const bookingData = {
            ...req.body,
            pricing: pricingId,
            totalCost: pricingData.totalCost // Add the totalCost from pricingData
        };
        const newBooking = await Booking.create(bookingData);

        // Respond with success and the booking details, including totalCost
        res.status(201).json({
            message: 'Booking created successfully!',
            booking: newBooking
        });
    } catch (error) {
        console.error('Error creating booking:', error);
        res.status(400).json({ message: error.toString() });
    }
};
export const getBookings = async (req, res) => {
    try {
        const bookings = await Booking.find();
        if (bookings.length === 0) {
            return res.status(404).json({ message: 'No bookings found.' });
        }
        res.status(200).json(bookings);
    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({ message: error.message });
    }
}

export const getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json(booking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

export const updateBooking = async (req, res) => {
    try {
        const updatedBooking = await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedBooking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json(updatedBooking);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

export const deleteBooking = async (req, res) => {
    try {
        const deletedBooking = await Booking.findByIdAndDelete(req.params.id);
        if (!deletedBooking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json({ message: 'Booking deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

export const getBookingsByCustomerEmail = async (req, res) => {
    try {
        const customerEmail = req.params.customerEmail;
        const bookings = await Booking.find({ email: customerEmail });
        res.status(200).json(bookings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const approveBooking = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const updatedBooking = await Booking.findByIdAndUpdate(bookingId, { status: 'Approved' }, { new: true });
        if (!updatedBooking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json(updatedBooking);
    } catch (error) {
        console.error('Error approving booking:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const completeBooking = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const updatedBooking = await Booking.findByIdAndUpdate(bookingId, { status: 'Completed' }, { new: true });
        if (!updatedBooking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json(updatedBooking);
    } catch (error) {
        console.error('Error approving booking:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const rejectedBooking = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const updatedBooking = await Booking.findByIdAndUpdate(bookingId, { status: 'Rejected' }, { new: true });
        if (!updatedBooking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json(updatedBooking);
    } catch (error) {
        console.error('Error Rejecting booking:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const getPendingBooking = async (req, res) => {
    try {
        const pendingBookings = await Booking.find({ status: 'Pending' });
        res.status(200).json(pendingBookings);
    }
    catch (error) {
        console.error('Error getPendingBooking booking:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

export const getApprovedBooking = async (req, res) => {
    try {
        // Assuming 'status' is the field representing the status of each booking
        const pendingBookings = await Booking.find({ status: 'Approved' });

        if (pendingBookings.length === 0) {
            return res.status(404).json([]);
        }

        res.status(200).json(pendingBookings);
    } catch (error) {
        console.error('Error fetching pending bookings:', error);
        res.status(500).json({ message: error.message });
    }
}

export const getRejectedBooking = async (req, res) => {
    try {
        // Assuming 'status' is the field representing the status of each booking
        const pendingBookings = await Booking.find({ status: 'Rejected' });

        if (pendingBookings.length === 0) {
            return res.status(404).json([]);
        }

        res.status(200).json(pendingBookings);
    } catch (error) {
        console.error('Error fetching pending bookings:', error);
        res.status(500).json({ message: error.message });
    }
}
export const getCompletedBooking = async (req, res) => {
    try {
        // Assuming 'status' is the field representing the status of each booking
        const pendingBookings = await Booking.find({ status: 'Completed' });

        if (pendingBookings.length === 0) {
            return res.status(404).json([]);
        }

        res.status(200).json(pendingBookings);
    } catch (error) {
        console.error('Error fetching pending bookings:', error);
        res.status(500).json({ message: error.message });
    }
}
export const getBookingByBookingId = async (req, res) => {
    try {
        const booking = await Booking.find({ Bookingid: Number(req.params.bookingId) });
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        res.json(booking);
    } catch (error) {
        console.error('Error fetching booking:', error);
        // Adjusted error handling to reflect the nature of the identifier
        res.status(500).json({ message: 'Internal server error' });
    }
};
