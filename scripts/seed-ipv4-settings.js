const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding IPv4 settings...');

  const settingsToCreate = [
    { 
      key: 'ipv4_price_per_ip', 
      value: '1.00', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'Price per IPv4', 
      description: 'Monthly cost per additional IPv4 address', 
      min: 0, 
      visible: true 
    },
    { 
      key: 'ipv4_setup_fee', 
      value: '0.00', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'IPv4 Setup Fee', 
      description: 'One-time setup fee for additional IPv4 addresses', 
      min: 0, 
      visible: true 
    },
    { 
      key: 'ipv4_max_per_vps', 
      value: '5', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'Maximum IPv4 per VPS', 
      description: 'Maximum IPv4 addresses per VPS instance', 
      min: 1, 
      max: 10, 
      visible: true 
    },
    { 
      key: 'ipv4_max_per_dedicated', 
      value: '10', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'Maximum IPv4 per Dedicated', 
      description: 'Maximum IPv4 addresses per dedicated server', 
      min: 1, 
      max: 50, 
      visible: true 
    },
    { 
      key: 'traffic_price_per_tb', 
      value: '0.50', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'Price per TB', 
      description: 'Cost per TB of additional traffic', 
      min: 0, 
      visible: true 
    },
    { 
      key: 'traffic_included_tb', 
      value: '1.0', 
      type: 'NUMBER', 
      category: 'ipv4', 
      label: 'Included Traffic (TB)', 
      description: 'Free traffic included per month', 
      min: 0, 
      visible: true 
    },
  ];

  for (const settingData of settingsToCreate) {
    const existingSetting = await prisma.setting.findUnique({
      where: { key: settingData.key },
    });

    if (!existingSetting) {
      console.log(`Creating setting ${settingData.key}...`);
      await prisma.setting.create({
        data: settingData,
      });
    } else {
      console.log(`Setting ${settingData.key} already exists, updating...`);
      await prisma.setting.update({
        where: { key: settingData.key },
        data: settingData,
      });
    }
  }

  console.log('IPv4 settings seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
