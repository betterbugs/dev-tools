'use client';
import { Suspense, useContext } from 'react';
import { CookiesProvider } from 'react-cookie';
import {
  LayoutContext,
  LayoutContextModel,
  LayoutContextProvider,
} from './contexts/layoutContexts';
import { ThemeProvider } from './contexts/themeContext';
import HeaderComponent from './components/layout/Header/headerComponent';
import FooterComponent from './components/layout/footer/footerComponent';
import CanonicalLink from './components/theme/canonicalLink/canonicalLink';
import { useMediaQuery } from 'react-responsive';
// import dynamic from 'next/dynamic'; // only used by the disabled AnimatedCursor
import { usePathname } from 'next/navigation';
import { dmSans } from './libs/dmSans';

// Custom green cursor (dot + halo). Disabled: uncomment this, the `useMediaQuery` check below
// and the <AnimatedCursor /> block in InnerContent to bring it back.
// const AnimatedCursor = dynamic(() => import('react-animated-cursor'), {
//   ssr: false,
// });

const InnerContent = ({ children }: { children: React.ReactNode }) => {
  const { isClient }: LayoutContextModel = useContext(LayoutContext);
  const isDesktopOrLaptop = useMediaQuery({ query: '(min-width: 1024px)' });
  const pathname = usePathname();

  return (
    <div className={`relative ${dmSans.variable}`}>
      {/* Custom cursor (disabled)
      {isClient && isDesktopOrLaptop && (
        <AnimatedCursor
          innerSize={8}
          outerSize={50}
          outerAlpha={0.2}
          innerScale={0.7}
          outerScale={3}
          color="0, 218, 146"
          showSystemCursor={true}
          clickables={[
            'a',
            'input[type="text"]',
            'input[type="email"]',
            'input[type="number"]',
            'input[type="submit"]',
            'input[type="image"]',
            'label[for]',
            'select',
            'textarea',
            'button',
            'link',
            { target: '.custom' },
          ]}
        />
      )}
      */}
      <Suspense>
        <HeaderComponent />
      </Suspense>
      {/* the header floats over the landing hero; tool pages need room beneath it */}
      {pathname !== '/' && <div className="h-[84px]" aria-hidden="true" />}
      {children}
      <FooterComponent />
    </div>
  );
};

const ClientLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <Suspense>
      <CookiesProvider>
        <LayoutContextProvider>
          <ThemeProvider>
            <CanonicalLink />
            <InnerContent>{children}</InnerContent>
          </ThemeProvider>
        </LayoutContextProvider>
      </CookiesProvider>
    </Suspense>
  );
};

export default ClientLayout;
