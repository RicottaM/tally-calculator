export const en = {
  app: {
    name: 'Tally',
  },
  theme: {
    switchToDark: 'Switch to dark theme',
    switchToLight: 'Switch to light theme',
  },
  actions: {
    retry: 'Retry',
    reload: 'Reload',
  },
  toast: {
    label: 'Notification',
    regionLabel: 'Notifications ({hotkey})',
  },
  errorBoundary: {
    message: 'Something went wrong',
  },
  errors: {
    division_by_zero: "Can't divide by zero",
    negative_square_root: "Can't take the root of a negative number",
    invalid_exponent: 'Exponent must be a whole number, −1000 to 1000',
    result_out_of_range: 'Result is out of range',
    invalid_operand: "That number can't be used",
    network_error: "Can't reach the calculation service",
    timeout: 'The calculation service is taking too long',
    internal_error: 'The calculation service ran into a problem',
    invalid_response: 'The calculation service sent an unexpected answer',
    malformed_request: 'The request was not understood. Reload the page',
    unsupported_media_type: 'The request was sent in the wrong format. Reload the page',
    payload_too_large: 'The request was too large. Reload the page',
    not_found: 'This operation is not available. Reload the page',
    method_not_allowed: 'This operation is not allowed. Reload the page',
  },
} as const
