// Configuration options served from server to prevent client-side manipulation
// Now enhanced with dynamic settings from database
import { SettingsService } from '@/lib/services/settings'

const CONFIG_OPTIONS = {
  internetSpeeds: [
    { id: 1, strength: 1000, name: "1 Gbps" },
    { id: 2, strength: 100, name: "100 Mbps" },
  ],
  
  ipv4Options: [
    { id: 1, name: "IPv4 1x" },
    { id: 2, name: "IPv4 2x" },
    { id: 3, name: "IPv4 3x" },
    { id: 4, name: "IPv4 4x" },
    { id: 5, name: "IPv4 5x" },
  ],
  
  vpsTemplates: [
    { id: "ub22", name: "Ubuntu 22", logo: "/ubuntu_logo.svg" },
    { id: "ub24", name: "Ubuntu 24", logo: "/ubuntu_logo.svg" },
    { id: "de10", name: "Debian 10", logo: "/debian_logo.svg" },
    { id: "de11", name: "Debian 11", logo: "/debian_logo.svg" },
    { id: "de12", name: "Debian 12", logo: "/debian_logo.svg" },
    { id: "de13", name: "Debian 13", logo: "/debian_logo.svg" },
  ],
  
  dedicatedSystems: [
    {
      id: "ubuntu-22.10-lts-server",
      name: "Ubuntu 22.10 LTS Server",
      typo: "ubuntu-22.10-lts-server",
      description: "",
      support: true,
      logo: "/ubuntu_logo.svg",
    },
    {
      id: "ubuntu-24.04-lts-server",
      name: "Ubuntu 24.04 LTS Server",
      typo: "ubuntu-24.04-lts-server",
      description: "",
      support: true,
      logo: "/ubuntu_logo.svg",
    },
    {
      id: "debian-13",
      name: "Debian 13",
      typo: "debian-13",
      description: "",
      support: true,
      logo: "/debian_logo.svg",
    },
    {
      id: "debian-12",
      name: "Debian 12",
      typo: "debian-12",
      description: "",
      support: true,
      logo: "/debian_logo.svg",
    },
    {
      id: "debian-11",
      name: "Debian 11",
      typo: "debian-11",
      description: "",
      support: true,
      logo: "/debian_logo.svg",
    },
    {
      id: "proxmox-ve",
      name: "Proxmox VE",
      typo: "proxmox-ve",
      description: "",
      support: true,
      logo: "/proxmox_logo.svg",
    },
    {
      id: "custom-iso",
      name: "Custom ISO",
      typo: "custom-iso",
      description: "Open ticket for setup or paste a product link in the notes at checkout.",
      support: false,
      logo: "/iso_logo.svg",
    },
  ]
}

/**
 * Get dynamic VPS configuration limits from settings
 */
export async function getVPSConfigLimits() {
  return await SettingsService.getVPSLimits()
}

/**
 * Get dynamic product configuration from settings
 */
export async function getProductConfig() {
  return await SettingsService.getProductDefaults()
}

/**
 * Get all configuration with settings applied
 */
export async function getDynamicConfig() {
  const vpsLimits = await getVPSConfigLimits()
  const productConfig = await getProductConfig()
  
  return {
    ...CONFIG_OPTIONS,
    vpsLimits,
    productConfig
  }
}

export { CONFIG_OPTIONS }

// Validation functions to check if client-provided values are valid
export function isValidInternetSpeed(speedId: number): boolean {
  return CONFIG_OPTIONS.internetSpeeds.some(speed => speed.id === speedId)
}

export function isValidIPv4Option(ipv4Id: number): boolean {
  return CONFIG_OPTIONS.ipv4Options.some(option => option.id === ipv4Id)
}

export function isValidVPSTemplate(templateId: string): boolean {
  return CONFIG_OPTIONS.vpsTemplates.some(template => template.id === templateId)
}

export function isValidDedicatedSystem(systemId: string): boolean {
  return CONFIG_OPTIONS.dedicatedSystems.some(system => system.id === systemId)
}