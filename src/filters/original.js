// Shows the camera frame unprocessed, for comparison with the other modes.
export default {
  id: 'original',
  name: 'Original',
  description: 'No processing, for comparison.',
  // No defaultStrength: this mode has no Strength slider.
  unprocessed: true, // Brightness and Sharpness are not applied either
  create: () => ({
    render: (frame) => frame,
  }),
};
