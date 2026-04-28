import { createLogger, format, transports } from 'winston';

const logger = createLogger({
  level: process.env.NODE_ENV || 'info',

  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.errors({ stack: true }),
    format.json()
  ),

  transports: [
    new transports.Console({
      format:
        process.env.NODE_ENV === 'developement'
          ? format.json()
          : format.combine(format.colorize(), format.simple())
    }),
  ],
});

export default logger;
