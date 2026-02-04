import { PrismaClient, Role, Lang, ModelStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const rootEmail = process.env.ROOT_EMAIL;

  if (!rootEmail) {
    console.error('ROOT_EMAIL environment variable is not set');
    process.exit(1);
  }

  // Determine root language
  const rootLangEnv = process.env.ROOT_LANG?.toUpperCase();
  const rootLang = Object.values(Lang).includes(rootLangEnv as Lang) 
    ? (rootLangEnv as Lang) 
    : Lang.ES;

  // Create Root User
  const rootUser = await prisma.user.upsert({
    where: { email: rootEmail },
    update: {},
    create: {
      email: rootEmail,
      name: 'Root Admin',
      role: Role.ROOT,
      lang_preference: rootLang,
    },
  });

  console.log('Root user created or already exists:', rootUser.email);

  // Create Initial Model
  const initialModel = await prisma.aIModel.upsert({
    where: { id: 'initial-gpt-4o-mini' },
    update: {},
    create: {
      id: 'initial-gpt-4o-mini',
      name: 'GPT-4o Mini (Free)',
      provider: 'openai',
      providerKey: 'sk-placeholder',
      status: ModelStatus.ACTIVE,
      priority: 1,
    },
  });

  console.log('Initial AI Model created:', initialModel.name);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
