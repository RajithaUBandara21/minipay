function isPositiveIntegerCents(value) {
  return Number.isInteger(value) && value > 0;
}

module.exports = { isPositiveIntegerCents };
