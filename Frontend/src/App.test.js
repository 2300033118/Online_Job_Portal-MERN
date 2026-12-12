import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn().mockResolvedValue({
      data: { success: true, data: { jobs: [], pagination: { total: 0, pages: 0 } } }
    })
  }
}));

test('renders the job search page', async () => {
  sessionStorage.clear();
  render(<App />);
  expect(screen.getByRole('heading', { name: /find your fit/i })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: /no jobs found just yet/i })).toBeInTheDocument();
});
