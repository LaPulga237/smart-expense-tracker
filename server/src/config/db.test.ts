import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMongoUri, validateMongoUri } from './db';

test('normalizeMongoUri strips quotes, whitespace, and accidental key prefix', () => {
  assert.equal(
    normalizeMongoUri('  "mongodb+srv://u:p@cluster.mongodb.net/fintrack"  '),
    'mongodb+srv://u:p@cluster.mongodb.net/fintrack'
  );
  assert.equal(
    normalizeMongoUri("MONGODB_URI='mongodb://localhost:27017/fintrack'"),
    'mongodb://localhost:27017/fintrack'
  );
});

test('validateMongoUri accepts valid strings and rejects placeholders or bad schemes', () => {
  assert.equal(validateMongoUri('').valid, false);
  assert.equal(validateMongoUri('MY_MONGODB_URI').valid, false);
  assert.equal(validateMongoUri('https://cluster.mongodb.net').valid, false);
  assert.equal(validateMongoUri('mongodb+srv://<user>:<password>@cluster.mongodb.net/db').valid, false);
  assert.equal(validateMongoUri('mongodb+srv://').valid, false);

  assert.equal(validateMongoUri('mongodb+srv://alice:secret@cluster0.abcde.mongodb.net/fintrack').valid, true);
  assert.equal(validateMongoUri('mongodb://localhost:27017/fintrack').valid, true);
});
