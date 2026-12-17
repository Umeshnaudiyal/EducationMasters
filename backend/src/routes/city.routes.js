import express from 'express';
import {
  getCities,
  getCitiesByState,
  getCitiesByDistrict,
  getCityById,
  createCity,
  updateCity,
  deleteCity,
  bulkActionCities,
} from '../controllers/city.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = express.Router();

const CITY_CACHE_PATTERNS = ['city*', 'cities*', 'institute*', 'state*', 'search*'];

router.post('/bulk', optionalAuth, invalidateCache(...CITY_CACHE_PATTERNS), bulkActionCities);
router.get('/by-state/:stateId', optionalAuth, cacheResponse(300), getCitiesByState);
router.get('/by-district/:districtId', optionalAuth, cacheResponse(300), getCitiesByDistrict);

router.route('/')
  .get(optionalAuth, cacheResponse(300), getCities)
  .post(optionalAuth, invalidateCache(...CITY_CACHE_PATTERNS), createCity);

router.route('/:id')
  .get(optionalAuth, cacheResponse(300), getCityById)
  .put(optionalAuth, invalidateCache(...CITY_CACHE_PATTERNS), updateCity)
  .delete(optionalAuth, invalidateCache(...CITY_CACHE_PATTERNS), deleteCity);

export default router;

