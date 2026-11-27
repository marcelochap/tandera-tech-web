const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./db');
const sanitizeMiddleware = require('./middleware/sanitize');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares Globais
app.use(cors({
    origin: (origin, callback) => {
        // Permite requisições sem origin (como mobile apps, curl ou requisições de mesma origem)
        if (!origin) return callback(null, true);

        const allowedOrigins = [
            'https://app.tanderatech.com.br',
            'https://www.tanderatech.com.br',
            'https://tandera-tech-web.vercel.app',
            'http://localhost:5500',
            'http://127.0.0.1:5500',
            'http://localhost:3000',
            'http://localhost:3001'
        ];

        try {
            const parsed = new URL(origin);
            const isTandera = parsed.hostname === 'tanderatech.com.br' || parsed.hostname.endsWith('.tanderatech.com.br');
            const isVercel = parsed.hostname.endsWith('.vercel.app');

            if (allowedOrigins.includes(origin) || isTandera || isVercel) {
                return callback(null, true);
            }
        } catch (e) {
            // Se URL falhar no parse, rejeita
        }

        callback(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json()); // Permite ler JSONs do body
app.use(sanitizeMiddleware); // Previne injeção de HTML script no body/params

// Inicialização não-bloqueante do MongoDB
connectDB().catch(err => {
    console.warn('⚠️ Conexão inicial com MongoDB não pôde ser estabelecida:', err.message);
});

// Middleware para garantir tentativa de conexão antes de rotas de autenticação
app.use('/api/auth', async (req, res, next) => {
    try {
        await connectDB();
    } catch (err) {
        // Loga e segue em frente - se a rota depender do banco, o controller responderá com 503 amigável
        console.warn('⚠️ Falha ao conectar MongoDB na rota auth:', err.message);
    }
    next();
});

// Rotas de Autenticação
app.use('/api/auth', require('./routes/authRoutes'));

// Rota raiz para health check
app.get('/api', (req, res) => res.json({ status: 'Tandera Auth API online.' }));

// Exporta o app para o runtime Serverless da Vercel
// Em desenvolvimento local, sobe o servidor normalmente
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`🚀 Servidor Auth rodando na porta: ${PORT}`);
    });
}

module.exports = app;
