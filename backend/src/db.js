const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async () => {
    // Reutiliza conexão ativa se já existir (1 = connected, 2 = connecting)
    if (mongoose.connection.readyState >= 1) {
        return mongoose.connection;
    }

    if (!cachedPromise) {
        const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/tanderaauth';
        const opts = {
            bufferCommands: false, // Evita travar requisições indefinidamente se o banco estiver fora
            serverSelectionTimeoutMS: 5000 // Timeout de 5s para não esgotar o limite da Vercel
        };

        cachedPromise = mongoose.connect(uri, opts)
            .then((m) => {
                console.log('✅ MongoDB conectado com sucesso');
                return m;
            })
            .catch((error) => {
                console.error('❌ Erro de conexão MongoDB:', error.message);
                cachedPromise = null; // Permite nova tentativa na próxima chamada
                throw error;
                // NUNCA chamar process.exit(1) em ambiente Serverless (Vercel)
            });
    }

    return cachedPromise;
};

module.exports = connectDB;

