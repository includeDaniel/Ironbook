import { videoSearchUrl } from './video';

describe('videoSearchUrl', () => {
  it('searches YouTube for how to do the exercise', () => {
    expect(videoSearchUrl('Voador (peck deck)')).toBe(
      'https://www.youtube.com/results?search_query=Voador%20(peck%20deck)%20como%20fazer',
    );
  });
});
