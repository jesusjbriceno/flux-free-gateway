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
      id: 'eceee7c9-af84-42c4-a234-a7bc2406546f',
      name: 'gpt-5-nano',
      provider: 'openai',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 10,
    },
    {
      id: '969c1d03-8e66-4f10-a9d4-a82febc8358c',
      name: 'claude-haiku-4-5-20251001',
      provider: 'anthropic',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 9,
    },
    {
      id: 'b5b82789-0643-4db4-9181-b4c1bc418306',
      name: 'gemini-3-flash-preview',
      provider: 'google',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 8,
    },
    {
      id: '0d0a32dd-a79c-435d-98a0-9ae584a38ee9',
      name: 'llama-3.3-70b-versatile',
      provider: 'groq',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 7,
    },
    {
      id: '30a208d8-2031-4756-a608-36ad06d3ab31',
      name: 'gpt-oss-120b',
      provider: 'cerebras',
      provider_key: 'sk-placeholder-change-me',
      status: ModelStatus.INACTIVE,
      priority: 6,
    },
    {
      id: '2f7ef596-e724-40fe-8798-36c7f3315384',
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
