import mongoose from 'mongoose';
import { asyncHandler } from './asyncHandler.js';
import { sendSuccess } from './apiResponse.js';

mongoose.set('transactionAsyncLocalStorage', true);

// Only database work belongs inside this callback. A competing unique insert
// can abort the snapshot, so replay from a fresh snapshot before replying.
export const transactional = (fn, status = 200) =>
  asyncHandler(async (req, res) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const data = await mongoose.connection.transaction(() => fn(req));
        return sendSuccess(res, data, status);
      } catch (err) {
        if (err.code !== 11000 || attempt >= 2) throw err;
      }
    }
  });
