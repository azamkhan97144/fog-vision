// Shows the camera frame unprocessed, for comparison with the other modes.
export default {
  id: 'original',
  name: 'Original',
  description: 'No processing, for comparison.',
  // Takes the frame texture and returns the texture to show.
  render: (frame) => frame,
};
