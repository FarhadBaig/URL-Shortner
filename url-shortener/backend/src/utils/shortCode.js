const { customAlphabet } = require('nanoid');

// Alphabet excludes visually ambiguous characters: 0/O, 1/l/I
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const CODE_LENGTH = 7;

const generate = customAlphabet(ALPHABET, CODE_LENGTH);

function generateShortCode() {
  return generate();
}

module.exports = { generateShortCode };
