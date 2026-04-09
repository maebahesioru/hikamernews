import { ReactNode } from 'react';
import Header from './Header';
import LeftSidebar from './LeftSidebar';
import RightSidebar from './RightSidebar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col xl:flex-row gap-8">
          {/* 左サイドバー */}
          <div className="order-2 xl:order-1">
            <LeftSidebar />
          </div>
          
          {/* メインコンテンツ */}
          <div className="flex-1 order-1 xl:order-2">
            {children}
          </div>
          
          {/* 右サイドバー */}
          <div className="order-3">
            <RightSidebar />
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}