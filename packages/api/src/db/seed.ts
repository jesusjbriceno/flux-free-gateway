import prisma from '../db.js';
import { Role, Lang, ModelStatus } from '../generated/prisma/client.js';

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

  // Create Initial Models
  const models = [
    {
      id: 'gpt-5-nano',
      name: 'gpt-5-nano',
      provider: 'openai',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 10,
    },
    {
      id: 'claude-haiku-4-5-20251001',
      name: 'claude-haiku-4-5-20251001',
      provider: 'anthropic',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 9,
    },
    {
      id: 'gemini-3-flash-preview',
      name: 'gemini-3-flash-preview',
      provider: 'google',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 8,
    },
    {
      id: 'llama-3.3-70b-versatile',
      name: 'llama-3.3-70b-versatile',
      provider: 'groq',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 7,
    },
    {
      id: 'gpt-oss-120b',
      name: 'gpt-oss-120b',
      provider: 'cerebras',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 6,
    },
    {
      id: 'stepfun/step-3.5-flash:free',
      name: 'stepfun/step-3.5-flash:free',
      provider: 'openrouter',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 5,
    }
  ];

  for (const model of models) {
    await prisma.aIModel.upsert({
      where: { id: model.id },
      update: {},
      create: model,
    });
  }

  console.log('Initial AI Models seeded as INACTIVE');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
