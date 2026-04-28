/**
 * Configuration Options Tests
 */

import { 
  CONFIG_OPTIONS, 
  isValidInternetSpeed, 
  isValidIPv4Option, 
  isValidVPSTemplate, 
  isValidDedicatedSystem 
} from '@/lib/config-options'

describe('Configuration Options', () => {
  describe('CONFIG_OPTIONS', () => {
    test('should have internet speed options', () => {
      expect(CONFIG_OPTIONS.internetSpeeds).toBeDefined()
      expect(Array.isArray(CONFIG_OPTIONS.internetSpeeds)).toBe(true)
      expect(CONFIG_OPTIONS.internetSpeeds.length).toBeGreaterThan(0)
      
      // Check structure of internet speed options
      CONFIG_OPTIONS.internetSpeeds.forEach(speed => {
        expect(speed).toHaveProperty('id')
        expect(speed).toHaveProperty('strength')
        expect(speed).toHaveProperty('name')
        expect(typeof speed.id).toBe('number')
        expect(typeof speed.strength).toBe('number')
        expect(typeof speed.name).toBe('string')
      })
    })

    test('should have IPv4 options', () => {
      expect(CONFIG_OPTIONS.ipv4Options).toBeDefined()
      expect(Array.isArray(CONFIG_OPTIONS.ipv4Options)).toBe(true)
      expect(CONFIG_OPTIONS.ipv4Options.length).toBe(5)
      
      // Check structure and expected values
      CONFIG_OPTIONS.ipv4Options.forEach((option, index) => {
        expect(option).toHaveProperty('id')
        expect(option).toHaveProperty('name')
        expect(option.id).toBe(index + 1)
        expect(option.name).toBe(`IPv4 ${index + 1}x`)
      })
    })

    test('should have VPS templates', () => {
      expect(CONFIG_OPTIONS.vpsTemplates).toBeDefined()
      expect(Array.isArray(CONFIG_OPTIONS.vpsTemplates)).toBe(true)
      expect(CONFIG_OPTIONS.vpsTemplates.length).toBeGreaterThan(0)
      
      // Check structure
      CONFIG_OPTIONS.vpsTemplates.forEach(template => {
        expect(template).toHaveProperty('id')
        expect(template).toHaveProperty('name')
        expect(template).toHaveProperty('logo')
        expect(typeof template.id).toBe('string')
        expect(typeof template.name).toBe('string')
        expect(typeof template.logo).toBe('string')
        expect(template.logo).toMatch(/\.(svg|png|jpg|jpeg|gif)$/)
      })
    })

    test('should have dedicated systems', () => {
      expect(CONFIG_OPTIONS.dedicatedSystems).toBeDefined()
      expect(Array.isArray(CONFIG_OPTIONS.dedicatedSystems)).toBe(true)
      expect(CONFIG_OPTIONS.dedicatedSystems.length).toBeGreaterThan(0)
      
      // Check structure
      CONFIG_OPTIONS.dedicatedSystems.forEach(system => {
        expect(system).toHaveProperty('id')
        expect(system).toHaveProperty('name')
        expect(system).toHaveProperty('typo')
        expect(system).toHaveProperty('description')
        expect(system).toHaveProperty('support')
        expect(system).toHaveProperty('logo')
        expect(typeof system.id).toBe('string')
        expect(typeof system.name).toBe('string')
        expect(typeof system.typo).toBe('string')
        expect(typeof system.description).toBe('string')
        expect(typeof system.support).toBe('boolean')
        expect(typeof system.logo).toBe('string')
        expect(system.logo).toMatch(/\.(svg|png|jpg|jpeg|gif)$/)
      })
    })

    test('should have specific internet speed options', () => {
      const speeds = CONFIG_OPTIONS.internetSpeeds
      
      // Should have 100 Mbps and 1 Gbps options
      expect(speeds.some(speed => speed.strength === 100)).toBe(true)
      expect(speeds.some(speed => speed.strength === 1000)).toBe(true)
      
      // Check specific configurations
      const speed100 = speeds.find(speed => speed.strength === 100)
      const speed1000 = speeds.find(speed => speed.strength === 1000)
      
      expect(speed100?.name).toBe('100 Mbps')
      expect(speed1000?.name).toBe('1 Gbps')
    })

    test('should have Ubuntu and Debian VPS templates', () => {
      const templates = CONFIG_OPTIONS.vpsTemplates
      
      // Should have Ubuntu templates
      expect(templates.some(template => template.name.includes('Ubuntu'))).toBe(true)
      
      // Should have Debian templates
      expect(templates.some(template => template.name.includes('Debian'))).toBe(true)
      
      // Check logos
      const ubuntuTemplates = templates.filter(template => template.name.includes('Ubuntu'))
      const debianTemplates = templates.filter(template => template.name.includes('Debian'))
      
      ubuntuTemplates.forEach(template => {
        expect(template.logo).toBe('/ubuntu_logo.svg')
      })
      
      debianTemplates.forEach(template => {
        expect(template.logo).toBe('/debian_logo.svg')
      })
    })

    test('should have specific dedicated systems', () => {
      const systems = CONFIG_OPTIONS.dedicatedSystems
      
      // Should have Ubuntu systems
      expect(systems.some(system => system.name.includes('Ubuntu'))).toBe(true)
      
      // Should have Debian systems
      expect(systems.some(system => system.name.includes('Debian'))).toBe(true)
      
      // Should have Proxmox
      expect(systems.some(system => system.name.includes('Proxmox'))).toBe(true)
      
      // Should have Custom ISO
      expect(systems.some(system => system.name === 'Custom ISO')).toBe(true)
      
      // Custom ISO should not have support
      const customIso = systems.find(system => system.name === 'Custom ISO')
      expect(customIso?.support).toBe(false)
      expect(customIso?.description).toContain('Open ticket')
    })
  })

  describe('isValidInternetSpeed', () => {
    test('should validate existing internet speed IDs', () => {
      CONFIG_OPTIONS.internetSpeeds.forEach(speed => {
        expect(isValidInternetSpeed(speed.id)).toBe(true)
      })
    })

    test('should reject invalid internet speed IDs', () => {
      expect(isValidInternetSpeed(999)).toBe(false)
      expect(isValidInternetSpeed(0)).toBe(false)
      expect(isValidInternetSpeed(-1)).toBe(false)
    })

    test('should handle non-number inputs gracefully', () => {
      expect(isValidInternetSpeed('1' as any)).toBe(false)
      expect(isValidInternetSpeed(null as any)).toBe(false)
      expect(isValidInternetSpeed(undefined as any)).toBe(false)
      expect(isValidInternetSpeed({} as any)).toBe(false)
    })
  })

  describe('isValidIPv4Option', () => {
    test('should validate existing IPv4 option IDs', () => {
      for (let i = 1; i <= 5; i++) {
        expect(isValidIPv4Option(i)).toBe(true)
      }
    })

    test('should reject invalid IPv4 option IDs', () => {
      expect(isValidIPv4Option(0)).toBe(false)
      expect(isValidIPv4Option(6)).toBe(false)
      expect(isValidIPv4Option(999)).toBe(false)
      expect(isValidIPv4Option(-1)).toBe(false)
    })

    test('should handle non-number inputs gracefully', () => {
      expect(isValidIPv4Option('1' as any)).toBe(false)
      expect(isValidIPv4Option(null as any)).toBe(false)
      expect(isValidIPv4Option(undefined as any)).toBe(false)
      expect(isValidIPv4Option({} as any)).toBe(false)
    })
  })

  describe('isValidVPSTemplate', () => {
    test('should validate existing VPS template IDs', () => {
      CONFIG_OPTIONS.vpsTemplates.forEach(template => {
        expect(isValidVPSTemplate(template.id)).toBe(true)
      })
    })

    test('should reject invalid VPS template IDs', () => {
      expect(isValidVPSTemplate('invalid-template')).toBe(false)
      expect(isValidVPSTemplate('windows-10')).toBe(false)
      expect(isValidVPSTemplate('')).toBe(false)
    })

    test('should handle non-string inputs gracefully', () => {
      expect(isValidVPSTemplate(123 as any)).toBe(false)
      expect(isValidVPSTemplate(null as any)).toBe(false)
      expect(isValidVPSTemplate(undefined as any)).toBe(false)
      expect(isValidVPSTemplate({} as any)).toBe(false)
    })

    test('should be case-sensitive', () => {
      // Find a valid template ID
      const validId = CONFIG_OPTIONS.vpsTemplates[0].id
      
      expect(isValidVPSTemplate(validId)).toBe(true)
      expect(isValidVPSTemplate(validId.toUpperCase())).toBe(false)
    })
  })

  describe('isValidDedicatedSystem', () => {
    test('should validate existing dedicated system IDs', () => {
      CONFIG_OPTIONS.dedicatedSystems.forEach(system => {
        expect(isValidDedicatedSystem(system.id)).toBe(true)
      })
    })

    test('should reject invalid dedicated system IDs', () => {
      expect(isValidDedicatedSystem('invalid-system')).toBe(false)
      expect(isValidDedicatedSystem('windows-server')).toBe(false)
      expect(isValidDedicatedSystem('')).toBe(false)
    })

    test('should handle non-string inputs gracefully', () => {
      expect(isValidDedicatedSystem(123 as any)).toBe(false)
      expect(isValidDedicatedSystem(null as any)).toBe(false)
      expect(isValidDedicatedSystem(undefined as any)).toBe(false)
      expect(isValidDedicatedSystem({} as any)).toBe(false)
    })

    test('should be case-sensitive', () => {
      // Find a valid system ID
      const validId = CONFIG_OPTIONS.dedicatedSystems[0].id
      
      expect(isValidDedicatedSystem(validId)).toBe(true)
      expect(isValidDedicatedSystem(validId.toUpperCase())).toBe(false)
    })

    test('should validate specific systems', () => {
      expect(isValidDedicatedSystem('ubuntu-22.10-lts-server')).toBe(true)
      expect(isValidDedicatedSystem('ubuntu-24.04-lts-server')).toBe(true)
      expect(isValidDedicatedSystem('debian-13')).toBe(true)
      expect(isValidDedicatedSystem('debian-12')).toBe(true)
      expect(isValidDedicatedSystem('debian-11')).toBe(true)
      expect(isValidDedicatedSystem('proxmox-ve')).toBe(true)
      expect(isValidDedicatedSystem('custom-iso')).toBe(true)
    })
  })
})