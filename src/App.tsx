/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ARButton, XR, Interactive } from '@react-three/xr';
import { Html, OrbitControls } from '@react-three/drei';
import ProfileCard from './components/ProfileCard';
import CameraCapture from './components/CameraCapture';
import StickerPeel from './components/StickerPeel';
import { db } from './lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { compressImage } from './lib/image';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'chromatic';

interface SavedCard {
  id: string;
  avatarUrl: string;
  isCutout: boolean;
  rarity: Rarity;
  timestamp: any;
}

interface Sticker {
  id: string;
  url: string;
  position: [number, number, number];
  rotation: number;
}

function Sticker3D({ sticker, onDelete }: { sticker: Sticker, onDelete: () => void }) {
  return (
    <Html
      position={sticker.position}
      transform
      distanceFactor={2.5}
      occlude="blending"
      pointerEvents="auto"
    >
      <div className="w-[160px] h-[160px] flex items-center justify-center pointer-events-auto">
        <StickerPeel
          imageSrc={sticker.url}
          width={160}
          rotate={sticker.rotation}
          initialPosition={{ x: 0, y: 0 }}
          onDelete={onDelete}
          className="pointer-events-auto"
        />
      </div>
    </Html>
  );
}

export default function App() {
  const [avatar, setAvatar] = useState('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=800&auto=format&fit=crop');
  const [isCutout, setIsCutout] = useState(false);
  const [savedCards, setSavedCards] = useState<SavedCard[]>([]);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(collection(db, 'cards'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cards = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SavedCard[];
      setSavedCards(cards);
    });
    return () => unsubscribe();
  }, []);

  const handleCapture = async (imageUri: string) => {
    setAvatar(imageUri);
    setIsCutout(true);

    const rarities: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'chromatic'];
    const rarity = rarities[Math.floor(Math.random() * rarities.length)];

    try {
      const compressedUri = await compressImage(imageUri);
      await addDoc(collection(db, 'cards'), {
        avatarUrl: compressedUri,
        isCutout: true,
        rarity,
        name: "张小龙",
        handle: "javicodes",
        address: "上海市国家会展中心",
        timestamp: serverTimestamp()
      });
    } catch (err) {
      console.error("Error saving to Firestore:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'cards', id));
    } catch (err) {
      console.error("Error deleting document:", err);
    }
  };

  const handleAddSticker = (url: string) => {
    const newSticker: Sticker = {
      id: Math.random().toString(36).substr(2, 9),
      url,
      // Random position in 3D space in front of camera
      position: [
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        -5 + (Math.random() - 0.5) * 2
      ],
      rotation: Math.random() * 40 - 20,
    };
    setStickers((prev) => [...prev, newSticker]);
  };

  const handleDeleteSticker = (id: string) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="h-screen w-full bg-[#0a0a0a] overflow-hidden relative">
      {/* 3D Scene Background */}
      <div className="absolute inset-0 z-0">
        <Canvas 
          camera={{ position: [0, 0, 5], fov: 75 }}
        >
          <XR>
            <ambientLight intensity={0.8} />
            <pointLight position={[10, 10, 10]} />
            <Suspense fallback={null}>
              {stickers.map((sticker) => (
                <Sticker3D 
                  key={sticker.id} 
                  sticker={sticker} 
                  onDelete={() => handleDeleteSticker(sticker.id)} 
                />
              ))}
            </Suspense>
            <OrbitControls enablePan={true} enableZoom={true} />
          </XR>
        </Canvas>
      </div>

      {/* Main UI Overlay (Fixed Bottom Tray) */}
      <div 
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none flex flex-col justify-end z-10"
      >
        {/* AR Start Button */}
        <div className="absolute top-4 right-4 pointer-events-auto">
          <ARButton 
            sessionInit={{
              requiredFeatures: ['hit-test'],
              optionalFeatures: ['dom-overlay'],
              domOverlay: { root: overlayRef.current! }
            }}
            className="!bg-white/10 !backdrop-blur-md !border !border-white/20 !px-6 !py-3 !rounded-full !text-white !font-bold hover:!bg-white/20 transition-all !static"
          />
        </div>

        <div className="w-full bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 lg:p-12 pointer-events-auto max-h-[50%] overflow-y-auto">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 items-end">
            
            {/* Camera Section (Bottom Left) */}
            <div className="flex flex-col items-center">
              <div className="w-full max-w-[300px]">
                <CameraCapture 
                  onCapture={handleCapture}
                  onClose={() => {}}
                />
              </div>
            </div>

            {/* Gallery Section (Bottom Right) */}
            <div className="flex flex-col overflow-x-auto pb-4">
              <h3 className="text-white/50 text-xs font-bold uppercase tracking-[0.2em] mb-4 ml-2">卡片库 (点击贴在空间)</h3>
              {savedCards.length > 0 ? (
                <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                  {savedCards.map((card) => (
                    <div 
                      key={card.id} 
                      className="relative flex-shrink-0 flex flex-col items-center group h-[180px] w-[140px] cursor-pointer"
                      onClick={() => handleAddSticker(card.avatarUrl)}
                    >
                      <div className="scale-[0.35] origin-top transition-all duration-500 group-hover:scale-[0.38]">
                        <ProfileCard
                          name="张小龙"
                          handle="javicodes"
                          address="上海市"
                          addressLabel="AR 贴纸"
                          iconUrl="https://www.transparenttextures.com/patterns/carbon-fibre.png"
                          avatarUrl={card.avatarUrl}
                          isCutout={card.isCutout}
                          rarity={card.rarity}
                          showUserInfo={true}
                          enableTilt={false}
                          behindGlowEnabled={true}
                          behindGlowColor="rgba(113, 196, 255, 0.4)"
                          innerGradient="linear-gradient(145deg, rgba(96, 73, 110, 0.5) 0%, rgba(113, 196, 255, 0.2) 100%)"
                          onDelete={() => handleDelete(card.id)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[120px] rounded-2xl border border-dashed border-white/5 bg-white/[0.02] flex items-center justify-center">
                  <span className="text-white/20 text-sm">拍摄一张照片开始</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


