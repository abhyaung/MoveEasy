import { service } from '../models/Service.js';

export const createService = async (req, res) => {
    try {
        const newService = await service.create(req.body);
        res.status(201).json(newService);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

export const getServices = async (req, res) => {
    try {
        const services = await service.find();
        if (services.length === 0) {
            return res.status(404).json({ message: 'No services found.' });
        }
        res.status(200).json(services);
    } catch (error) {
        console.error('Error fetching services:', error);
        res.status(500).json({ message: error.message });
    }
}

export const getServiceById = async (req, res) => {
    try {
        const serviceItem = await service.findById(req.params.id);
        if (!serviceItem) {
            return res.status(404).json({ message: 'Service not found' });
        }
        res.status(200).json(serviceItem);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

export const updateService = async (req, res) => {
    try {
        const updatedService = await service.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedService) {
            return res.status(404).json({ message: 'Service not found' });
        }
        res.status(200).json(updatedService);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

export const deleteService = async (req, res) => {
    try {
        const deletedService = await service.findByIdAndDelete(req.params.id);
        if (!deletedService) {
            return res.status(404).json({ message: 'Service not found' });
        }
        res.status(200).json({ message: 'Service deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}
