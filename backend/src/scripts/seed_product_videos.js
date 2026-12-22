require('dotenv').config({ path: 'backend/.env' });
const mongoose = require('mongoose');
const fs = require('fs');
const dns = require('dns');
try { dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']); } catch (e) {}

const Product = require('../models/Product');

async function seed() {
  console.log('Connecting to Mongo at', process.env.MONGO_URI ? 'URI set' : 'NO URI');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to Mongo successfully');

  const cliniqueImages = [
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1608248597359-566b607212a5?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80'
  ];
  const cliniqueVideo = '/uploads/videos/clinique_demo.mp4';

  const levisImages = [
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=800&q=80'
  ];
  const levisVideo = '/uploads/videos/levis_demo.mp4';

  // 1. Update all Clinique products
  const resClinique = await Product.updateMany(
    { title: { $regex: /clinique/i } },
    {
      $set: {
        brand: 'Clinique',
        video: cliniqueVideo,
        videoUrl: cliniqueVideo,
        videos: [cliniqueVideo],
        thumbnail: cliniqueImages[0],
        images: cliniqueImages
      }
    }
  );
  console.log('Updated Clinique products in Mongo:', resClinique.modifiedCount);

  // 2. Update Levi's products (including prod_1)
  const resLevis = await Product.updateMany(
    { $or: [{ id: 'prod_1' }, { title: { $regex: /levi/i } }] },
    {
      $set: {
        brand: "Levi's",
        video: levisVideo,
        videoUrl: levisVideo,
        videos: [levisVideo],
        thumbnail: levisImages[0],
        images: levisImages
      }
    }
  );
  console.log('Updated Levis products in Mongo:', resLevis.modifiedCount);

  // 3. Update store_snapshot.json too
  const snapshotPath = 'backend/data/store_snapshot.json';
  if (fs.existsSync(snapshotPath)) {
    const snap = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
    if (snap.products) {
      let count = 0;
      snap.products.forEach(p => {
        if (p.title && p.title.toLowerCase().includes('clinique')) {
          p.brand = 'Clinique';
          p.video = cliniqueVideo;
          p.videoUrl = cliniqueVideo;
          p.videos = [cliniqueVideo];
          p.thumbnail = cliniqueImages[0];
          p.images = cliniqueImages;
          count++;
        }
        if (p.id === 'prod_1' || (p.title && p.title.toLowerCase().includes('levi'))) {
          p.brand = "Levi's";
          p.video = levisVideo;
          p.videoUrl = levisVideo;
          p.videos = [levisVideo];
          p.thumbnail = levisImages[0];
          p.images = levisImages;
          count++;
        }
      });
      fs.writeFileSync(snapshotPath, JSON.stringify(snap, null, 2));
      console.log('Updated store_snapshot.json items:', count);
    }
  }

  await mongoose.disconnect();
  console.log('Seed completed successfully!');
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
