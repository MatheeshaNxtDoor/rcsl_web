'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { User, Menu, X, Check, CalendarRange, UserRound, Settings, LogOut } from 'lucide-react';
import gsap from 'gsap';
import { useCurrency } from '@/context/CurrencyContext';
import { authClient } from '@/lib/auth/client';

const LANGUAGES = [
    {
        code: 'en',
        label: 'English',
        flag: 'https://flagcdn.com/w40/gb.png',
    },
    {
        code: 'fr',
        label: 'Français',
        flag: 'https://flagcdn.com/w40/fr.png',
    },
    {
        code: 'ru',
        label: 'Русский',
        flag: 'https://flagcdn.com/w40/ru.png',
    },
    {
        code: 'de',
        label: 'Deutsch',
        flag: 'https://flagcdn.com/w40/de.png',
    },
    {
        code: 'tr',
        label: 'Türkçe',
        flag: 'https://flagcdn.com/w40/tr.png',
    },
    {
        code: 'zh',
        label: '中文',
        flag: 'https://flagcdn.com/w40/cn.png',
    },
    {
        code: 'hi',
        label: 'हिन्दी',
        flag: 'https://flagcdn.com/w40/in.png',
    },
    {
        code: 'ja',
        label: '日本語',
        flag: 'https://flagcdn.com/w40/jp.png',
    },
    {
        code: 'it',
        label: 'Italiano',
        flag: 'https://flagcdn.com/w40/it.png',
    },
    {
        code: 'pl',
        label: 'Polski',
        flag: 'https://flagcdn.com/w40/pl.png',
    },
] as const;

type HeaderProps = {
    variant?: 'white' | 'black';
};

export default function Header({ variant = 'white' }: HeaderProps) {
    const isBlack = variant === 'black';

    const currentLocale = useLocale();
    const pathname = usePathname();
    const router = useRouter();
    const t = useTranslations('navigation');

    const [langOpen, setLangOpen] = useState(false);
    const [currencyOpen, setCurrencyOpen] = useState(false);
    const [userDropdownOpen, setUserDropdownOpen] = useState(false);
    const [menuMounted, setMenuMounted] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [userName, setUserName] = useState<string | null>(null);
    const [userGreetingName, setUserGreetingName] = useState<string>('');
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

    const { selectedCurrency, setSelectedCurrency, supportedCurrencies, currencyInfo } = useCurrency();

    const langRef = useRef<HTMLDivElement>(null);
    const currencyRef = useRef<HTMLDivElement>(null);
    const userDropdownRef = useRef<HTMLDivElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const linksRef = useRef<HTMLDivElement>(null);

    // Track client mounting for React Portal
    useEffect(() => {
        setMounted(true);
    }, []);

    // Fetch user profile name or session
    useEffect(() => {
        let isMounted = true;
        fetch('/api/auth/me')
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!isMounted) return;
                if (data?.success && data.user) {
                    const rawName =
                        data.profile?.firstName ||
                        data.user?.name ||
                        data.user?.email?.split('@')[0] ||
                        '';
                    setUserGreetingName(rawName);
                    setUserName(rawName ? rawName.slice(0, 10) : null);
                    setIsAuthenticated(true);
                } else {
                    setUserName(null);
                    setUserGreetingName('');
                    setIsAuthenticated(false);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setUserName(null);
                    setUserGreetingName('');
                    setIsAuthenticated(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    // Close language, currency and user dropdowns on click outside
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (langRef.current && !langRef.current.contains(e.target as Node)) {
                setLangOpen(false);
            }
            if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
                setCurrencyOpen(false);
            }
            if (userDropdownRef.current && !userDropdownRef.current.contains(e.target as Node)) {
                setUserDropdownOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Track scroll position for backdrop styling (only for sticky white variant)
    useEffect(() => {
        if (isBlack) return;

        function handleScroll() {
            setScrolled(window.scrollY > 20);
        }
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [isBlack]);

    // GSAP Slide Animation for Sidebar Menu
    useEffect(() => {
        if (menuMounted) {
            // Lock background scroll
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';

            // Animate Backdrop in
            if (backdropRef.current) {
                gsap.fromTo(
                    backdropRef.current,
                    { opacity: 0 },
                    { opacity: 1, duration: 0.3, ease: 'power2.out' }
                );
            }

            // Animate Drawer in from right
            if (drawerRef.current) {
                gsap.fromTo(
                    drawerRef.current,
                    { x: '100%' },
                    { x: '0%', duration: 0.45, ease: 'power3.out' }
                );
            }

            // Stagger nav links slightly
            if (linksRef.current?.children) {
                gsap.fromTo(
                    linksRef.current.children,
                    { opacity: 0, x: 25 },
                    {
                        opacity: 1,
                        x: 0,
                        duration: 0.35,
                        stagger: 0.04,
                        ease: 'power2.out',
                        delay: 0.15,
                    }
                );
            }

            // Close on Escape key
            const handleKeyDown = (e: KeyboardEvent) => {
                if (e.key === 'Escape') closeMenu();
            };
            window.addEventListener('keydown', handleKeyDown);

            return () => {
                document.body.style.overflow = originalOverflow;
                window.removeEventListener('keydown', handleKeyDown);
            };
        }
    }, [menuMounted]);

    const openMenu = () => {
        setMenuMounted(true);
    };

    const closeMenu = () => {
        if (drawerRef.current && backdropRef.current) {
            gsap.to(backdropRef.current, {
                opacity: 0,
                duration: 0.25,
                ease: 'power2.in',
            });
            gsap.to(drawerRef.current, {
                x: '100%',
                duration: 0.35,
                ease: 'power3.in',
                onComplete: () => {
                    setMenuMounted(false);
                },
            });
        } else {
            setMenuMounted(false);
        }
    };

    // Switch locale while preserving the current route, query params, and hash, then refresh the page
    const handleSelectLanguage = (newLocale: string) => {
        setLangOpen(false);
        if (newLocale === currentLocale) return;

        try {
            document.cookie = `NEXT_LOCALE=${encodeURIComponent(
                newLocale
            )}; path=/; max-age=31536000; SameSite=Lax`;
        } catch {
            // Ignore cookie errors
        }

        const path = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
        const segments = path.split('/').filter(Boolean);
        const supportedLocales = LANGUAGES.map((lang) => lang.code as string);

        if (segments.length > 0 && supportedLocales.includes(segments[0])) {
            segments[0] = newLocale;
        } else {
            segments.unshift(newLocale);
        }

        const newPath = '/' + segments.join('/');
        const search = typeof window !== 'undefined' ? window.location.search : '';
        const hash = typeof window !== 'undefined' ? window.location.hash : '';
        const targetUrl = newPath + search + hash;

        // Perform a hard page navigation to guarantee all server components,
        // client contexts, and translations re-mount cleanly with fresh state
        if (typeof window !== 'undefined') {
            window.location.href = targetUrl;
        } else {
            router.push(targetUrl);
        }
    };

    const activeLang =
        LANGUAGES.find((lang) => lang.code === currentLocale) || LANGUAGES[0];

    const localizedPath = (path: string) => {
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        return `/${currentLocale}${cleanPath === '/' ? '' : cleanPath}`;
    };

    const handleUserClick = () => {
        if (!isAuthenticated) {
            router.push(localizedPath('/auth'));
        } else {
            setUserDropdownOpen((prev) => !prev);
        }
    };

    const handleLogout = async () => {
        setUserDropdownOpen(false);
        try {
            await authClient.signOut();
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            setIsAuthenticated(false);
            setUserName(null);
            setUserGreetingName('');
            window.location.href = localizedPath('/auth');
        }
    };

    const textColorClass = isBlack
        ? 'text-black hover:text-black/70'
        : 'text-white hover:text-white/80';

    return (
        <>
            <header
                className={
                    isBlack
                        ? 'relative w-full bg-transparent z-40'
                        : `fixed top-0 left-0 z-50 w-full transition-colors duration-300 ${scrolled ? 'bg-black/60 backdrop-blur-md shadow-sm' : 'bg-transparent'
                        }`
                }
            >
                <nav className="w-full">
                    <div className="section relative">
                        <div className="relative max-w-[90rem] w-full flex flex-row items-center justify-between px-4 sm:px-6 md:px-[3.125rem]">
                            {/* Logo */}
                            <Link href={localizedPath('/')} className="flex flex-row items-center">
                                <Image
                                    width={2000}
                                    height={1000}
                                    src={
                                        isBlack
                                            ? '/images/common/logo-dark-rcsl.png'
                                            : '/images/common/logo-white-rcsl.png'
                                    }
                                    alt="Rental Cars Sri Lanka"
                                    priority
                                    className="object-contain w-[7rem] h-[4.25rem] sm:w-[8.125rem] sm:h-[5.125rem]"
                                />
                            </Link>

                            {/* Right Side Icons & Texts */}
                            <div className="flex flex-row items-center gap-4 sm:gap-5 md:gap-7">
                                {/* Account / User Icon + Text / Dropdown */}
                                <div className="relative" ref={userDropdownRef}>
                                    <button
                                        type="button"
                                        onClick={handleUserClick}
                                        aria-label={userName || t('login')}
                                        aria-expanded={userDropdownOpen}
                                        className={`flex items-center gap-2 p-1 transition-colors cursor-pointer ${textColorClass}`}
                                    >
                                        <User className="w-5 h-5 stroke-[1.8]" />
                                        <span className="hidden md:inline text-sm font-medium tracking-wide">
                                            {userName || t('login')}
                                        </span>
                                    </button>

                                    {/* Authenticated Dropdown Menu */}
                                    {isAuthenticated && userDropdownOpen && (
                                        <div className="absolute right-0 mt-3 w-56 rounded-xl bg-white/95 backdrop-blur-md py-2 shadow-2xl ring-1 ring-black/10 z-50 animate-in fade-in zoom-in-95 duration-150">
                                            {/* Greeting header: Hi {username} */}
                                            <div className="px-4 py-2.5 border-b border-gray-100">
                                                <p className="text-xs font-semibold text-gray-400 tracking-wider">
                                                    {t('account')}
                                                </p>
                                                <p className="text-sm font-bold text-gray-900 truncate mt-0.5">
                                                    {t('hi_user', { name: userGreetingName || userName || '' })}
                                                </p>
                                            </div>

                                            {/* Navigation options */}
                                            <div className="py-1">
                                                <Link
                                                    href={localizedPath('/account')}
                                                    onClick={() => setUserDropdownOpen(false)}
                                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-black transition-colors"
                                                >
                                                    <CalendarRange className="w-4 h-4 text-gray-500 shrink-0" />
                                                    <span>{t('my_bookings')}</span>
                                                </Link>

                                                <Link
                                                    href={localizedPath('/account/profile')}
                                                    onClick={() => setUserDropdownOpen(false)}
                                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-black transition-colors"
                                                >
                                                    <UserRound className="w-4 h-4 text-gray-500 shrink-0" />
                                                    <span>{t('profile')}</span>
                                                </Link>

                                                <Link
                                                    href={localizedPath('/account/settings')}
                                                    onClick={() => setUserDropdownOpen(false)}
                                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-black transition-colors"
                                                >
                                                    <Settings className="w-4 h-4 text-gray-500 shrink-0" />
                                                    <span>{t('settings')}</span>
                                                </Link>
                                            </div>

                                            {/* Divider */}
                                            <div className="h-px bg-gray-100 my-1" />

                                            {/* Logout */}
                                            <div className="py-1">
                                                <button
                                                    type="button"
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors text-left cursor-pointer"
                                                >
                                                    <LogOut className="w-4 h-4 text-red-600 shrink-0" />
                                                    <span>{t('logout')}</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Currency Selector Dropdown (Hidden on mobile & tablet, available in menu drawer) */}
                                <div className="relative hidden lg:block" ref={currencyRef}>
                                    <button
                                        type="button"
                                        onClick={() => setCurrencyOpen((prev) => !prev)}
                                        className={`flex items-center gap-1.5 p-1 rounded focus:outline-none cursor-pointer transition-colors ${textColorClass}`}
                                        aria-label="Select currency"
                                        aria-expanded={currencyOpen}
                                    >
                                        <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 tracking-wider">
                                            {currencyInfo.code}
                                        </span>
                                        <span className="text-sm font-medium tracking-wide">
                                            {currencyInfo.symbol}
                                        </span>
                                    </button>

                                    {currencyOpen && (
                                        <div className="absolute right-0 mt-3 w-56 max-h-80 overflow-y-auto rounded-xl bg-white/95 backdrop-blur-md py-2 shadow-2xl ring-1 ring-black/5 z-50 animate-in fade-in zoom-in-95 duration-150">
                                            <div className="px-3.5 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                                Currency
                                            </div>
                                            {supportedCurrencies.map((curr) => {
                                                const isSelected = curr.code === selectedCurrency;
                                                return (
                                                    <button
                                                        key={curr.code}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedCurrency(curr.code);
                                                            setCurrencyOpen(false);
                                                        }}
                                                        className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left transition-colors cursor-pointer ${isSelected
                                                            ? 'bg-gray-100 font-semibold text-gray-900'
                                                            : 'text-gray-700 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <span className="w-9 font-bold text-xs text-gray-900">
                                                                {curr.code}
                                                            </span>
                                                            <span className="text-xs text-gray-600">
                                                                {curr.name} ({curr.symbol})
                                                            </span>
                                                        </div>
                                                        {isSelected && (
                                                            <Check className="w-4 h-4 text-gray-900 shrink-0" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Language Selector Dropdown + Text (Hidden on mobile & tablet, available in menu drawer) */}
                                <div className="relative hidden lg:block" ref={langRef}>
                                    <button
                                        type="button"
                                        onClick={() => setLangOpen((prev) => !prev)}
                                        className={`flex items-center gap-2 p-1 rounded focus:outline-none cursor-pointer transition-colors ${textColorClass}`}
                                        aria-label="Select language"
                                        aria-expanded={langOpen}
                                    >
                                        <img
                                            src={activeLang.flag}
                                            alt={activeLang.label}
                                            className="w-[1.4rem] h-[0.95rem] object-cover rounded-xs shadow-xs"
                                        />
                                        <span className="text-sm font-medium tracking-wide">
                                            {activeLang.label}
                                        </span>
                                    </button>

                                    {langOpen && (
                                        <div className="absolute right-0 mt-3 w-40 rounded-xl bg-white/95 backdrop-blur-md py-2 shadow-2xl ring-1 ring-black/5 z-50 animate-in fade-in zoom-in-95 duration-150">
                                            <div className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                                Language
                                            </div>
                                            {LANGUAGES.map((lang) => {
                                                const isSelected = lang.code === currentLocale;
                                                return (
                                                    <button
                                                        key={lang.code}
                                                        type="button"
                                                        onClick={() => handleSelectLanguage(lang.code)}
                                                        className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left transition-colors cursor-pointer ${isSelected
                                                            ? 'bg-gray-100 font-semibold text-gray-900'
                                                            : 'text-gray-700 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <img
                                                                src={lang.flag}
                                                                alt={lang.label}
                                                                className="w-5 h-3.5 object-cover rounded-xs"
                                                            />
                                                            <span>{lang.label}</span>
                                                        </div>
                                                        {isSelected && (
                                                            <Check className="w-4 h-4 text-gray-900" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {/* Hamburger Menu Button + Text */}
                                <button
                                    type="button"
                                    onClick={openMenu}
                                    className={`flex items-center gap-2 p-1 focus:outline-none cursor-pointer transition-colors ${textColorClass}`}
                                    aria-label={t('menu.button_text')}
                                >
                                    <Menu className="w-6 h-6 stroke-[2]" />
                                    <span className="hidden md:inline text-sm font-medium tracking-wide">
                                        {t('menu.button_text')}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                </nav>
            </header>

            {/* GSAP Slide-out Menu Drawer via Portal so it never clips or overlaps */}
            {mounted &&
                menuMounted &&
                createPortal(
                    <div className="fixed inset-0 z-[99999] flex justify-end">
                        {/* Backdrop */}
                        <div
                            ref={backdropRef}
                            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                            onClick={closeMenu}
                        />

                        {/* Drawer Content */}
                        <div
                            ref={drawerRef}
                            className="relative w-full max-w-sm bg-white h-screen shadow-2xl flex flex-col justify-between p-8 z-[100000]"
                            style={{ willChange: 'transform' }}
                        >
                            <div>
                                <div className="flex items-center justify-between pb-6 border-b border-gray-100">
                                    <span className="text-xl font-bold text-gray-900">
                                        {t('menu.button_text')}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={closeMenu}
                                        className="p-1 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
                                        aria-label="Close menu"
                                    >
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>

                                <div ref={linksRef} className="flex flex-col gap-4 mt-6">
                                    <Link
                                        href={localizedPath('/')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.home')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/business')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.business_rentals')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/about')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.about')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/reserve')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.fleet')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/booking/online-check-in')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.online_checkin')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/contact/work-with-us')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.work_with_us')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/contact')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.contact')}
                                    </Link>
                                    <Link
                                        href={localizedPath('/account')}
                                        onClick={closeMenu}
                                        className="text-lg font-medium text-gray-800 hover:text-black transition-colors"
                                    >
                                        {t('menu.my_bookings')}
                                    </Link>
                                </div>
                            </div>

                            {/* Bottom Section */}
                            <div className="pt-6 border-t border-gray-100 flex flex-col gap-3">
                                {/* Mobile Language Picker */}
                                <div className="flex items-center justify-between px-1">
                                    <span className="text-sm font-medium text-gray-600">Language</span>
                                    <select
                                        value={currentLocale}
                                        onChange={(e) => handleSelectLanguage(e.target.value)}
                                        className="text-sm font-semibold bg-gray-100 border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-800 focus:outline-none"
                                    >
                                        {LANGUAGES.map((lang) => (
                                            <option key={lang.code} value={lang.code}>
                                                {lang.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Mobile Currency Picker */}
                                <div className="flex items-center justify-between px-1">
                                    <span className="text-sm font-medium text-gray-600">Currency</span>
                                    <select
                                        value={selectedCurrency}
                                        onChange={(e) => setSelectedCurrency(e.target.value)}
                                        className="text-sm font-semibold bg-gray-100 border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-800 focus:outline-none"
                                    >
                                        {supportedCurrencies.map((curr) => (
                                            <option key={curr.code} value={curr.code}>
                                                {curr.code} ({curr.symbol}) - {curr.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <Link
                                    href={localizedPath(isAuthenticated ? '/account' : '/auth')}
                                    onClick={closeMenu}
                                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#601B59] border border-[#601B59] text-white font-medium hover:bg-white/90 hover:border-[#601B59] hover:text-black transition-colors"
                                >
                                    <User className="w-5 h-5" />
                                    <span>{userName || t('login')}</span>
                                </Link>
                                {isAuthenticated && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            closeMenu();
                                            handleLogout();
                                        }}
                                        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 transition-colors cursor-pointer text-sm"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        <span>{t('logout')}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}