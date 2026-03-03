// ---------------------------------------------------------------------------
// Winston logger – JSON in production, colorized console in dev
// ---------------------------------------------------------------------------
const { createLogger, format, transports } = require('winston');

// Lazy-read so this can be required before config is fully initialised
const level = process.env.LOG_LEVEL || 'info';
const isDev = (process.env.NODE_ENV || 'development') === 'development';

const logger = createLogger({
  level,
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),
    isDev ? format.combine(format.colorize(), format.simple()) : format.json()
  ),
  transports: [new transports.Console()],
});

module.exports = logger;
