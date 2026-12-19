import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)));

afterEach(() => vi.restoreAllMocks());

it('loads movies, then adds one', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementationOnce(() => json({ a: { title: 'Heat', openingText: '', releaseDate: '' } }))
    .mockImplementationOnce(() => json({ name: 'b' }));

  render(<App />);
  expect(await screen.findByText('Heat')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Title'), 'Arrival');
  await userEvent.click(screen.getByRole('button', { name: 'Add movie' }));

  expect(await screen.findByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenLastCalledWith(
    expect.stringContaining('/movies.json'),
    expect.objectContaining({ method: 'POST' }),
  );
});

it('asks for a title before saving', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() => json(null));
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Add movie' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Give the movie a title.');
});
