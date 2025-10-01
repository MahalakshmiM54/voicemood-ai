// src/services/weather.ts
'use server';

/**
 * @fileOverview A service for providing weather information.
 *
 * - getWeatherTool - A Genkit tool that provides weather information for a given location.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const weatherData: { [key: string]: any } = {
  'san francisco': {
    temperature: '65°F',
    windSpeed: '10 mph',
    description: 'Partly cloudy',
  },
  'new york': {
    temperature: '75°F',
    windSpeed: '5 mph',
    description: 'Sunny',
  },
  london: {
    temperature: '60°F',
    windSpeed: '15 mph',
    description: 'Cloudy with a chance of rain',
  },
  tokyo: {
    temperature: '80°F',
    windSpeed: '8 mph',
    description: 'Humid and sunny',
  },
};

const getCurrentWeather = async (location: string): Promise<any> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(weatherData[location.toLowerCase()] || {
        temperature: 'N/A',
        windSpeed: 'N/A',
        description: `Weather information for ${location} is not available.`,
      });
    }, 500);
  });
};

export const getWeatherTool = ai.defineTool(
  {
    name: 'getWeather',
    description: 'Provides the current weather conditions, including temperature, wind speed, and a brief description, for a specific geographical location.',
    inputSchema: z.object({
      location: z.string().describe('The location to get the weather for.'),
    }),
    outputSchema: z.object({
      temperature: z.string().describe('The current temperature.'),
      windSpeed: z.string().describe('The current wind speed.'),
      description: z.string().describe('A brief description of the weather conditions.'),
    }),
  },
  async (input) => {
    const weather = await getCurrentWeather(input.location);
    return weather;
  }
);
