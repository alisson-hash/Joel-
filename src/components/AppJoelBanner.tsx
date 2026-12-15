import React, { useState } from 'react';
import { Plane } from 'lucide-react';

const BANNER_SRC = '/assets/aistudio/Banner_Aviator__Batendo_a_Meta_com_Jo_l__1__035bca7f.png';

export const AppJoelBanner: React.FC = () => {
  const [imgError, setImgError] = useState<boolean>(false);

  return (
    <div className="w-full relative overflow-hidden select-none bg-[#07090e] border-b border-slate-800/80">
      <div className="w-full relative overflow-hidden">
        {!imgError ? (
          <img
            src={BANNER_SRC}
            alt="Batendo a Meta com Joél - Aviator"
            onError={() => setImgError(true)}
            className="w-full h-auto block pointer-events-none select-none"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
          />
        ) : (
          <div className="w-full h-40 sm:h-56 bg-gradient-to-r from-[#0b0f19] via-[#170b14] to-[#0b0f19] flex items-center justify-center gap-3">
            <Plane className="w-10 h-10 text-rose-500/60" />
            <span className="text-xl font-bold text-white">App do Joél</span>
          </div>
        )}
      </div>
    </div>
  );
};
