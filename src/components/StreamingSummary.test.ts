import { summarize } from './StreamingSummary';
import type { WatchOptions } from '../lib/api';

const p = (id: number, name: string) => ({ id, name, logoPath: null });
const none: WatchOptions = { region: 'US', link: null, stream: [], ads: [], free: [], rent: [], buy: [] };

describe('summarize', () => {
  it('leads with the user’s own services', () => {
    expect(summarize({ ...none, stream: [p(8, 'Netflix'), p(9, 'Prime Video')] }, new Set([9]))).toEqual({ text: 'On your Prime Video', highlight: true });
    expect(summarize({ ...none, ads: [p(73, 'Tubi TV')] }, new Set([73])).text).toBe('On your Tubi TV');
  });

  it('names subscription services, then free ones, then rent/buy', () => {
    const many = [p(1, 'Netflix'), p(2, 'Hulu'), p(3, 'Max'), p(4, 'Peacock')];
    expect(summarize({ ...none, stream: many }, new Set()).text).toBe('Streaming on Netflix, Hulu +2');
    expect(summarize({ ...none, ads: [p(73, 'Tubi TV')], free: [p(191, 'Kanopy')] }, new Set()).text).toBe('Free on Tubi TV, Kanopy');
    expect(summarize({ ...none, rent: [p(2, 'Apple TV')] }, new Set()).text).toBe('Rent or buy only');
    expect(summarize(none, new Set()).text).toBe('Not streaming');
  });
});
