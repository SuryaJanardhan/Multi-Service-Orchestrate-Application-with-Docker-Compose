const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');
const amqp = require('amqplib');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Configure databases & message brokers using env variables
const pgConfig = {
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'postgres',
};

const redisUrl = `redis://${process.env.REDIS_HOST || 'redis'}:${process.env.REDIS_PORT || '6379'}`;

const rabbitmqUrl = `amqp://${process.env.RABBITMQ_USER || 'guest'}:${process.env.RABBITMQ_PASSWORD || 'guest'}@${process.env.RABBITMQ_HOST || 'rabbitmq'}:${process.env.RABBITMQ_PORT || '5672'}`;

// Init Pool for postgres
const pool = new Pool(pgConfig);

// Health check endpoint
app.get('/health', async (req, res) => {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      postgres: { status: 'disconnected', details: null },
      redis: { status: 'disconnected', details: null },
      rabbitmq: { status: 'disconnected', details: null },
    }
  };

  let hasError = false;

  // 1. Check PostgreSQL
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    if (result.rows.length > 0) {
      healthStatus.services.postgres.status = 'connected';
    } else {
      throw new Error('No query result');
    }
  } catch (error) {
    hasError = true;
    healthStatus.services.postgres.status = 'failed';
    healthStatus.services.postgres.details = error.message;
  }

  // 2. Check Redis
  const redisClient = createClient({ url: redisUrl });
  try {
    await redisClient.connect();
    const pong = await redisClient.ping();
    if (pong === 'PONG') {
      healthStatus.services.redis.status = 'connected';
    } else {
      throw new Error('Ping failed');
    }
    await redisClient.disconnect();
  } catch (error) {
    hasError = true;
    healthStatus.services.redis.status = 'failed';
    healthStatus.services.redis.details = error.message;
    try {
      await redisClient.disconnect();
    } catch (_) {}
  }

  // 3. Check RabbitMQ
  try {
    const connection = await amqp.connect(rabbitmqUrl);
    const channel = await connection.createChannel();
    await channel.close();
    await connection.close();
    healthStatus.services.rabbitmq.status = 'connected';
  } catch (error) {
    hasError = true;
    healthStatus.services.rabbitmq.status = 'failed';
    healthStatus.services.rabbitmq.details = error.message;
  }

  if (hasError) {
    healthStatus.status = 'degraded';
    return res.status(200).json(healthStatus); // Return 200 with degraded state, or 500 if preferred. We'll return 200 so UI receives full response details even when degraded.
  }

  res.status(200).json(healthStatus);
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Backend API is running.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server listening on port ${PORT}`);
});
