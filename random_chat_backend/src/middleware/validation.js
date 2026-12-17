const Joi = require('joi');

// Joi Schemas
const schemas = {
    signup: Joi.object({
        username: Joi.string().min(3).max(50).required(), // Relaxed: removed alphanum to allow full names
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
    }),
    login: Joi.object({
        email: Joi.string().required(), // Changed from username to email to match controller/frontend
        password: Joi.string().required()
    }),
    saveChat: Joi.object({
        roomId: Joi.string().required(), // UUID or ObjectId
        // If saveChat endpoint existed, we'd validate body here.
        // Assuming this is for validting payloads if we had an endpoint.
    })
};

// Validation Middleware Factory
const validate = (schemaKey) => {
    return (req, res, next) => {
        const schema = schemas[schemaKey];
        if (!schema) {
            return res.status(500).json({ message: 'Validation schema not found' });
        }

        const { error } = schema.validate(req.body);
        if (error) {
            const message = error.details.map(i => i.message).join(',');
            return res.status(400).json({ success: false, message: `Validation Error: ${message}` });
        }
        next();
    };
};

module.exports = {
    schemas,
    validate
};
