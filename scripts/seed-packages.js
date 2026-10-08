/**
 * Seeds the `packages` and `package_feature` tables with the three
 * rental plans (standard / plus / premium) and their localized features.
 *
 * Re-running is safe: existing rows for these package keys are replaced.
 *
 * Usage: node scripts/seed-packages.js
 */

require("dotenv/config");
const { Client } = require("pg");

const PACKAGES = [
  {
    key: "standard",
    packageId: 15,
    features: [
      {
        name: "Collision Damage Waiver (CDW)",
        fr: "Exonération en cas de collision (CDW)",
        ru: "Страховка от повреждений при ДТП (CDW)",
      },
      {
        name: "Standard Deposit",
        fr: "Dépôt standard",
        ru: "Стандартный депозит",
      },
      {
        name: "Full Excess",
        fr: "Franchise complète",
        ru: "Полная франшиза",
      },
      {
        name: "Airport delivery and collection",
        fr: "Livraison et restitution à l'aéroport",
        ru: "Доставка и возврат в аэропорту",
      },
    ],
  },
  {
    key: "plus",
    packageId: 16,
    features: [
      {
        name: "Everything in Standard, plus:",
        fr: "Tout ce qui est inclus dans Standard, plus :",
        ru: "Всё из пакета «Стандарт», а также:",
      },
      {
        name: "Glass, lights and tyre protection",
        fr: "Protection vitres, phares et pneus",
        ru: "Защита стёкол, фар и шин",
      },
      {
        name: "Reduced Excess",
        fr: "Franchise réduite",
        ru: "Сниженная франшиза",
      },
      {
        name: "Reduced deposit",
        fr: "Dépôt réduit",
        ru: "Сниженный депозит",
      },
    ],
  },
  {
    key: "premium",
    packageId: 17,
    features: [
      {
        name: "Everything in Plus, plus:",
        fr: "Tout ce qui est inclus dans Plus, plus :",
        ru: "Всё из пакета «Плюс», а также:",
      },
      {
        name: "Zero excess",
        fr: "Franchise zéro",
        ru: "Нулевая франшиза",
      },
      {
        name: "Lowest deposit",
        fr: "Dépôt le plus bas",
        ru: "Минимальный депозит",
      },
      {
        name: "Temporary Sri Lankan Driving Permit included.",
        fr: "Permis de conduire temporaire sri-lankais inclus.",
        ru: "Временное водительское удостоверение Шри-Ланки включено.",
      },
    ],
  },
];

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const keys = PACKAGES.map((pkg) => pkg.key);

    // Replace any previous seed for these package keys.
    await client.query(
      `DELETE FROM package_feature WHERE package_id IN (
         SELECT id FROM packages WHERE package_key = ANY($1)
       )`,
      [keys]
    );
    await client.query(
      `DELETE FROM packages WHERE package_key = ANY($1)`,
      [keys]
    );

    for (const pkg of PACKAGES) {
      const { rows } = await client.query(
        `INSERT INTO packages (package_key, package_id) VALUES ($1, $2) RETURNING id`,
        [pkg.key, pkg.packageId]
      );
      const packageUuid = rows[0].id;

      for (const feature of pkg.features) {
        await client.query(
          `INSERT INTO package_feature (feature_name, feature_desciption, package_id)
           VALUES ($1, $2, $3)`,
          [
            feature.name,
            JSON.stringify({ en: feature.name, fr: feature.fr, ru: feature.ru }),
            packageUuid,
          ]
        );
      }

      console.log(`Seeded ${pkg.key} (package_id ${pkg.packageId}) with ${pkg.features.length} features`);
    }

    console.log("Done.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
