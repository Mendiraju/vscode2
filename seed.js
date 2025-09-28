const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const seedData = [
  {
    "category": "Women",
    "image_url": "https://picsum.photos/id/1015/800/600",
    "prompt_text": "Portrait of a woman in neon cyberpunk lighting, cinematic, high detail."
  },
  {
    "category": "Men", 
    "image_url": "https://picsum.photos/id/1016/800/600",
    "prompt_text": "Elderly man with wise eyes, soft Rembrandt-style lighting, high detail."
  },
  {
    "category": "Couple",
    "image_url": "https://picsum.photos/id/1020/800/600", 
    "prompt_text": "Romantic couple on a rainy city street, cinematic bokeh lights."
  },
  {
    "category": "Kids",
    "image_url": "https://picsum.photos/id/1024/800/600",
    "prompt_text": "Child playing with paper planes in golden afternoon sunlight."
  },
  {
    "category": "Animals",
    "image_url": "https://picsum.photos/id/1027/800/600",
    "prompt_text": "Close-up portrait of a fox, ultra-detailed fur, eye contact."
  },
  {
    "category": "Women",
    "image_url": "https://picsum.photos/id/1035/800/600",
    "prompt_text": "Futuristic fashion portrait, metallic clothing, minimal background."
  },
  {
    "category": "Men",
    "image_url": "https://picsum.photos/id/1033/800/600",
    "prompt_text": "Streetwear man posing under neon signs, gritty, high detail."
  },
  {
    "category": "Couple",
    "image_url": "https://picsum.photos/id/1043/800/600",
    "prompt_text": "Couple silhouette at sunset on a rooftop, cinematic grading."
  },
  {
    "category": "Kids",
    "image_url": "https://picsum.photos/id/1050/800/600",
    "prompt_text": "Kid with colorful balloons on a windy day, whimsical style."
  },
  {
    "category": "Animals",
    "image_url": "https://picsum.photos/id/1053/800/600",
    "prompt_text": "Majestic horse galloping in misty landscape, dramatic lighting."
  },
  {
    "category": "Women",
    "image_url": "https://picsum.photos/id/1060/800/600",
    "prompt_text": "Studio portrait of a woman with soft pastel tones, editorial feel."
  },
  {
    "category": "Men",
    "image_url": "https://picsum.photos/id/1067/800/600",
    "prompt_text": "Portrait of a man with dramatic side lighting, film grain."
  },
  {
    "category": "Couple",
    "image_url": "https://picsum.photos/id/1074/800/600",
    "prompt_text": "Playful couple dancing in a retro diner, neon reflections."
  },
  {
    "category": "Kids",
    "image_url": "https://picsum.photos/id/1080/800/600",
    "prompt_text": "Child exploring an ancient library, warm tones, adventurous."
  },
  {
    "category": "Animals",
    "image_url": "https://picsum.photos/id/1084/800/600",
    "prompt_text": "Colorful parrot close-up with sharp feathers and lively expression."
  }
];

async function seed() {
  const client = await pool.connect();
  
  try {
    console.log('Starting database seeding...');
    
    // Check if data already exists
    const existingCount = await client.query('SELECT COUNT(*) FROM prompts');
    const count = parseInt(existingCount.rows[0].count);
    
    if (count > 0) {
      console.log(`📊 Database already has ${count} prompts. Skipping seed.`);
      console.log('💡 To re-seed, delete all prompts first: DELETE FROM prompts;');
      return;
    }
    
    console.log('🌱 Seeding database with sample prompts...');
    
    // Insert seed data
    for (const prompt of seedData) {
      await client.query(
        'INSERT INTO prompts (category, image_url, prompt_text) VALUES ($1, $2, $3)',
        [prompt.category, prompt.image_url, prompt.prompt_text]
      );
    }
    
    const finalCount = await client.query('SELECT COUNT(*) FROM prompts');
    console.log(`✅ Successfully seeded ${finalCount.rows[0].count} prompts!`);
    
    // Show sample of inserted data
    const sample = await client.query('SELECT id, category, LEFT(prompt_text, 50) as preview FROM prompts LIMIT 5');
    console.log('\n📝 Sample data inserted:');
    sample.rows.forEach(row => {
      console.log(`  ${row.id}: [${row.category}] ${row.preview}...`);
    });
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run seed if called directly
if (require.main === module) {
  seed().catch(console.error);
}

module.exports = { seed, seedData };