/**
 * IPv4 Management System Test Setup
 * 
 * This file contains test utilities and setup functions for IPv4 management tests.
 */

import { IPv4ProxmoxService } from '@/lib/ipv4-proxmox';
import { MACBindingService } from '@/lib/mac-binding';
import { SDNNetworkService } from '@/lib/sdn-networks';

// Test data factories
export const createMockIPv4Block = (overrides: any = {}) => ({
  id: 'block-1',
  name: 'Test Network',
  network: '192.168.1.0/24',
  gateway: '192.168.1.1',
  subnetMask: '255.255.255.0',
  allocationType: 'SUBNET',
  datacenter: 'NYC-01',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  assignments: [],
  reservations: [],
  vxlanConfigs: [],
  ...overrides
});

export const createMockIPv4Assignment = (overrides: any = {}) => ({
  id: 'assignment-1',
  ipv4BlockId: 'block-1',
  serviceId: 'service-1',
  userId: 'user-1',
  ipAddress: '192.168.1.10',
  subnetMask: '255.255.255.0',
  gateway: '192.168.1.1',
  macAddress: '00:11:22:33:44:55',
  isReserved: false,
  isActive: true,
  assignedAt: new Date(),
  releasedAt: null,
  notes: 'Test assignment',
  ipv4Block: createMockIPv4Block(),
  service: {
    id: 'service-1',
    name: 'Test VM',
    type: 'VPS',
    status: 'ACTIVE'
  },
  user: {
    id: 'user-1',
    username: 'testuser',
    email: 'test@example.com'
  },
  vxlanConfigs: [],
  macBindings: [],
  ...overrides
});

export const createMockIPv4Reservation = (overrides: any = {}) => ({
  id: 'reservation-1',
  ipv4BlockId: 'block-1',
  userId: 'user-1',
  ipAddress: '192.168.1.20',
  reason: 'Future expansion',
  reservedBy: 'admin-1',
  reservedAt: new Date(),
  expiresAt: null,
  isActive: true,
  ipv4Block: createMockIPv4Block(),
  user: {
    id: 'user-1',
    username: 'testuser',
    email: 'test@example.com'
  },
  reservedByUser: {
    id: 'admin-1',
    username: 'admin',
    email: 'admin@example.com'
  },
  ...overrides
});

export const createMockVXLANConfig = (overrides: any = {}) => ({
  id: 'vxlan-1',
  name: 'Test VXLAN',
  vni: 1000,
  ipv4BlockId: 'block-1',
  ipv4AssignmentId: null,
  userId: 'user-1',
  isDatacenterWide: false,
  isForced: false,
  config: JSON.stringify({ mtu: 1500, multicast: '239.1.1.1' }),
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ipv4Block: createMockIPv4Block(),
  ipv4Assignment: null,
  user: {
    id: 'user-1',
    username: 'testuser',
    email: 'test@example.com'
  },
  ...overrides
});

export const createMockSDNNetwork = (overrides: any = {}) => ({
  id: 'sdn-1',
  name: 'Test SDN Network',
  userId: 'user-1',
  datacenter: 'NYC-01',
  networkConfig: JSON.stringify({
    vlan: 100,
    subnet: '10.0.0.0/24',
    gateway: '10.0.0.1',
    bridge: 'vmbr100',
    mtu: 1500,
    dhcp: { enabled: true, range: '10.0.0.100-10.0.0.200' }
  }),
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  user: {
    id: 'user-1',
    username: 'testuser',
    email: 'test@example.com'
  },
  ...overrides
});


export const createMockMACBinding = (overrides: any = {}) => ({
  id: 'binding-1',
  macAddress: '00:11:22:33:44:55',
  ipv4AssignmentId: 'assignment-1',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ipv4Assignment: createMockIPv4Assignment(),
  ...overrides
});

// Test utilities
export const createMockProxmoxDatacenter = (overrides: any = {}) => ({
  id: 'dc-1',
  name: 'NYC-01',
  node: 'node-1',
  host: '192.168.1.100',
  port: 8006,
  username: 'root@pam',
  password: 'password',
  ...overrides
});

export const createMockProxmoxVM = (overrides: any = {}) => ({
  vmid: 100,
  name: 'test-vm',
  status: 'running',
  cpu: 2,
  memory: 4096,
  disk: 50,
  ...overrides
});

export const createMockProxmoxCT = (overrides: any = {}) => ({
  vmid: 200,
  name: 'test-ct',
  status: 'running',
  cpu: 1,
  memory: 2048,
  disk: 25,
  ...overrides
});

// Validation utilities
export const isValidIPAddress = (ip: string): boolean => {
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return ipRegex.test(ip);
};

export const isValidCIDR = (cidr: string): boolean => {
  const cidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\/(?:[0-9]|[1-2][0-9]|3[0-2])$/;
  return cidrRegex.test(cidr);
};

export const isValidMACAddress = (mac: string): boolean => {
  const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
  return macRegex.test(mac);
};

export const isValidVNI = (vni: number): boolean => {
  return vni >= 1 && vni <= 16777215;
};

export const isValidVLAN = (vlan: number): boolean => {
  return vlan >= 1 && vlan <= 4094;
};

// Test data generators
export const generateRandomIP = (): string => {
  const octets = Array.from({ length: 4 }, () => Math.floor(Math.random() * 256));
  return octets.join('.');
};

export const generateRandomMAC = (): string => {
  const hex = '0123456789ABCDEF';
  const mac = Array.from({ length: 6 }, () => 
    Array.from({ length: 2 }, () => hex[Math.floor(Math.random() * 16)]).join('')
  );
  return mac.join(':');
};

export const generateRandomVNI = (): number => {
  return Math.floor(Math.random() * 16777215) + 1;
};

export const generateRandomVLAN = (): number => {
  return Math.floor(Math.random() * 4094) + 1;
};

// Mock service instances
export const createMockServices = () => ({
  ipv4ProxmoxService: new IPv4ProxmoxService(),
  macBindingService: new MACBindingService(),
  sdnService: new SDNNetworkService()
});

// Test environment setup
export const setupTestEnvironment = () => {
  // Set test environment variables
  // Note: NODE_ENV is read-only, so we don't set it
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
  process.env.NEXTAUTH_SECRET = 'test-secret';
  process.env.NEXTAUTH_URL = 'http://localhost:3000';
  
  // Mock console methods to reduce noise in tests
  const originalConsole = console;
  global.console = {
    ...originalConsole,
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
  };
};

export const cleanupTestEnvironment = () => {
  // Restore console methods
  global.console = console;
  
  // Clear all mocks
  jest.clearAllMocks();
  jest.resetAllMocks();
};

// Test assertions
export const assertIPv4Block = (block: any) => {
  expect(block).toHaveProperty('id');
  expect(block).toHaveProperty('name');
  expect(block).toHaveProperty('network');
  expect(block).toHaveProperty('gateway');
  expect(block).toHaveProperty('subnetMask');
  expect(block).toHaveProperty('allocationType');
  expect(block).toHaveProperty('datacenter');
  expect(block).toHaveProperty('isActive');
  expect(block).toHaveProperty('createdAt');
  expect(block).toHaveProperty('updatedAt');
  
  expect(isValidCIDR(block.network)).toBe(true);
  expect(isValidIPAddress(block.gateway)).toBe(true);
  expect(['SUBNET', 'INDIVIDUAL']).toContain(block.allocationType);
};

export const assertIPv4Assignment = (assignment: any) => {
  expect(assignment).toHaveProperty('id');
  expect(assignment).toHaveProperty('ipAddress');
  expect(assignment).toHaveProperty('subnetMask');
  expect(assignment).toHaveProperty('gateway');
  expect(assignment).toHaveProperty('isActive');
  expect(assignment).toHaveProperty('assignedAt');
  
  expect(isValidIPAddress(assignment.ipAddress)).toBe(true);
  expect(isValidIPAddress(assignment.gateway)).toBe(true);
  
  if (assignment.macAddress) {
    expect(isValidMACAddress(assignment.macAddress)).toBe(true);
  }
};

export const assertVXLANConfig = (config: any) => {
  expect(config).toHaveProperty('id');
  expect(config).toHaveProperty('name');
  expect(config).toHaveProperty('vni');
  expect(config).toHaveProperty('isActive');
  expect(config).toHaveProperty('createdAt');
  expect(config).toHaveProperty('updatedAt');
  
  expect(isValidVNI(config.vni)).toBe(true);
  expect(typeof config.config).toBe('string');
  
  try {
    JSON.parse(config.config);
  } catch (error) {
    fail('VXLAN config should be valid JSON');
  }
};

export const assertSDNNetwork = (network: any) => {
  expect(network).toHaveProperty('id');
  expect(network).toHaveProperty('name');
  expect(network).toHaveProperty('datacenter');
  expect(network).toHaveProperty('isActive');
  expect(network).toHaveProperty('createdAt');
  expect(network).toHaveProperty('updatedAt');
  
  expect(typeof network.networkConfig).toBe('string');
  
  try {
    const config = JSON.parse(network.networkConfig);
    expect(config).toHaveProperty('vlan');
    expect(isValidVLAN(config.vlan)).toBe(true);
  } catch (error) {
    fail('SDN network config should be valid JSON');
  }
};


export const assertMACBinding = (binding: any) => {
  expect(binding).toHaveProperty('id');
  expect(binding).toHaveProperty('macAddress');
  expect(binding).toHaveProperty('ipv4AssignmentId');
  expect(binding).toHaveProperty('isActive');
  expect(binding).toHaveProperty('createdAt');
  expect(binding).toHaveProperty('updatedAt');
  
  expect(isValidMACAddress(binding.macAddress)).toBe(true);
};
