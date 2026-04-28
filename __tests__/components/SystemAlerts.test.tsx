/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SystemAlerts from '@/app/cp/components/SystemAlerts';

// Mock fetch
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('SystemAlerts Component', () => {
  const mockStatistics = {
    pendingTickets: 5,
    systemHealth: 85,
    activeServices: 10,
    totalUsers: 100,
    monthlyRevenue: 5000,
    pendingInvoices: 3
  };

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('renders system alerts with correct statistics', async () => {
    // Mock successful API response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dismissedAlerts: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ services: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ statistics: mockStatistics })
    });

    render(<SystemAlerts statistics={mockStatistics} />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.queryByText('Loading System Alerts')).not.toBeInTheDocument();
    });
    
    expect(screen.getByText(/System Alerts/)).toBeInTheDocument();
    expect(screen.getByText('System-Status Warnung')).toBeInTheDocument();
    expect(screen.getByText('5 Offene Support-Tickets')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    render(<SystemAlerts statistics={mockStatistics} />);
    
    expect(screen.getByText('Loading System Alerts')).toBeInTheDocument();
  });

  it('handles alert dismissal correctly', async () => {
    const mockOnAlertDismiss = jest.fn();
    
    // Mock successful API response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dismissedAlerts: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ services: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ statistics: mockStatistics })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true })
    });

    render(<SystemAlerts statistics={mockStatistics} onAlertDismiss={mockOnAlertDismiss} />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.queryByText('Loading System Alerts')).not.toBeInTheDocument();
    });

    // Find and click dismiss button
    const dismissButtons = screen.getAllByTitle('Dismiss Alert');
    if (dismissButtons.length > 0) {
      fireEvent.click(dismissButtons[0]);
      
      // Wait for API call
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/admin/alerts/dismiss', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: expect.stringContaining('alertId')
        });
      });
    }
  });

  it('shows success message when alert is dismissed', async () => {
    // Mock successful API response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dismissedAlerts: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ services: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ statistics: mockStatistics })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true })
    });

    render(<SystemAlerts statistics={mockStatistics} />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.queryByText('Loading System Alerts')).not.toBeInTheDocument();
    });

    // Find and click dismiss button
    const dismissButtons = screen.getAllByTitle('Dismiss Alert');
    if (dismissButtons.length > 0) {
      fireEvent.click(dismissButtons[0]);
      
      // Wait for success message
      await waitFor(() => {
        expect(screen.getByText('Alert dismissed successfully')).toBeInTheDocument();
      });
    }
  });

  it('handles API errors gracefully', async () => {
    // Mock API error
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    render(<SystemAlerts statistics={mockStatistics} />);
    
    // Wait for error to appear
    await waitFor(() => {
      expect(screen.getByText(/Failed to fetch latest data/)).toBeInTheDocument();
    });
  });

  it('shows refresh button and handles refresh', async () => {
    // Mock successful API response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dismissedAlerts: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ services: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ statistics: mockStatistics })
    });

    render(<SystemAlerts statistics={mockStatistics} />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.queryByText('Loading System Alerts')).not.toBeInTheDocument();
    });

    // Find and click refresh button
    const refreshButton = screen.getByText('Refresh');
    fireEvent.click(refreshButton);
    
    // Verify refresh was called
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/services');
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/statistics');
  });

  it('shows "All Systems Operational" when no alerts', () => {
    const healthyStats = {
      pendingTickets: 0,
      systemHealth: 99,
      activeServices: 5,
      totalUsers: 50,
      monthlyRevenue: 10000,
      pendingInvoices: 0
    };

    // Mock successful API response with no alerts
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ dismissedAlerts: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ services: [] })
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ statistics: healthyStats })
    });

    render(<SystemAlerts statistics={healthyStats} />);
    
    // Wait for component to load
    waitFor(() => {
      expect(screen.getByText('All Systems Operational')).toBeInTheDocument();
      expect(screen.getByText('No active alerts or issues requiring attention.')).toBeInTheDocument();
    });
  });
});