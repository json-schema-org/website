import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';
import React from 'react';
import Image from 'next/image';

function ListItem({
  children,
  onClick,
  'data-test': dataTest,
}: {
  children: React.ReactNode;
  onClick: () => void;
  'data-test'?: string;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      className='p-2 hover:bg-gray-200 dark:hover:bg-gray-700 focus-visible:bg-gray-200 dark:focus-visible:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer rounded-md transition duration-150 flex row gap-2 w-full text-sm text-left'
      data-test={dataTest}
    >
      {children}
    </button>
  );
}

export default function DarkModeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsDarkMode(resolvedTheme === 'dark');
  }, [resolvedTheme]);

  const [showSelect, setShowSelect] = useState(false);
  const [activeThemeIcon, setActiveThemeIcon] = useState(
    '/icons/theme-switch.svg',
  );

  useEffect(() => {
    switch (theme) {
      case 'system':
        return setActiveThemeIcon('/icons/theme-switch.svg');
      case 'light':
        return setActiveThemeIcon('/icons/sun.svg');
      case 'dark':
        return setActiveThemeIcon('/icons/moon.svg');
    }
  }, [theme, resolvedTheme]);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && showSelect) {
      setShowSelect(false);
      menuButtonRef.current?.focus();
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && !event.currentTarget.contains(next)) {
      setShowSelect(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowSelect(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const flipTheme = () => {
    setShowSelect(false);

    if (resolvedTheme === 'dark') {
      setTheme('light');
    } else if (resolvedTheme === 'light') {
      setTheme('dark');
    }
  };

  const handleSelectTheme = (selectedTheme: 'system' | 'light' | 'dark') => {
    setTheme(selectedTheme);
    setShowSelect(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div
      ref={dropdownRef}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      className='relative flex h-10 items-center dark-mode-toggle-container'
      data-resolved-theme={resolvedTheme ?? ''}
    >
      <div className='flex items-center'>
        <button
          type='button'
          onClick={flipTheme}
          className='dark-mode-toggle rounded-l-md dark:hover:bg-gray-700 p-1.5 hover:bg-gray-100 transition duration-150'
          data-test='dark-mode-toggle'
          aria-label={
            resolvedTheme === 'dark'
              ? 'Switch to light theme'
              : 'Switch to dark theme'
          }
        >
          <Image
            src={activeThemeIcon}
            alt='Dark Mode'
            width={25}
            height={25}
            style={{
              // Invert the icon color based on the theme, theme of the light mode is dark
              filter: isDarkMode ? 'invert(1)' : 'invert(0)',
            }}
            data-test='theme-icon'
          />
        </button>
        <button
          type='button'
          ref={menuButtonRef}
          onClick={() => setShowSelect((open) => !open)}
          className='rounded-r-md dark:hover:bg-gray-700 px-1.5 py-1.5 hover:bg-gray-100 transition duration-150'
          data-test='theme-menu-button'
          aria-label='Choose theme'
          aria-expanded={showSelect}
        >
          <svg
            width='12'
            height='12'
            viewBox='0 0 12 12'
            aria-hidden='true'
            style={{ filter: isDarkMode ? 'invert(1)' : 'invert(0)' }}
          >
            <path
              d='M2.2 4.3 L6 8 L9.8 4.3'
              fill='none'
              stroke='#212121'
              strokeWidth='1.4'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
        </button>
      </div>
      <div
        onMouseLeave={() => setShowSelect(false)}
        className={`absolute right-0 top-10 p-2 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700 z-10 w-max ${
          showSelect ? 'block' : 'hidden'
        }`}
        data-test='theme-dropdown'
      >
        <ListItem
          onClick={() => handleSelectTheme('system')}
          data-test='select-system-theme'
        >
          <Image
            src={'/icons/theme-switch.svg'}
            alt='System theme'
            width={18}
            height={18}
            style={{ filter: isDarkMode ? 'invert(1)' : 'invert(0)' }}
          />
          System
        </ListItem>
        <ListItem
          onClick={() => handleSelectTheme('light')}
          data-test='select-light-theme'
        >
          <Image
            src={'/icons/sun.svg'}
            alt='Light theme'
            width={18}
            height={18}
            style={{ filter: isDarkMode ? 'invert(1)' : 'invert(0)' }}
          />
          Light
        </ListItem>
        <ListItem
          onClick={() => handleSelectTheme('dark')}
          data-test='select-dark-theme'
        >
          <Image
            src={'/icons/moon.svg'}
            alt='Dark theme'
            width={18}
            height={18}
            style={{ filter: isDarkMode ? 'invert(1)' : 'invert(0)' }}
          />
          Dark
        </ListItem>
      </div>
    </div>
  );
}
