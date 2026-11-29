import { getTranslations } from "next-intl/server";

export default async function Footer() {
    const t = await getTranslations("footer");
    const year = new Date().getFullYear();

    return (
        <div className="section relative overflow-hidden">
            <div className="relative mx-auto flex w-full max-w-[90rem] flex-col items-center px-4 pb-6 pt-10 sm:px-6 sm:pt-12 lg:px-[3.125rem] lg:pt-[3.125rem]">
                <div className="grid w-full grid-cols-1 gap-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-8 lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-0">
                    <div className="flex min-w-0 flex-col justify-between gap-10 sm:col-span-2 lg:col-span-4 lg:row-span-1 lg:pr-8">
                        <div className="flex max-w-[25rem] flex-col items-start gap-[0.625rem]">
                            <h4>{t('title')}</h4>
                            <p className="!font-medium">{t('description')}</p>
                        </div>

                        <div className="flex max-w-[27rem] flex-col items-start gap-4">
                            <div className="flex min-w-0 w-full items-start gap-[0.625rem]">
                                <img
                                    src="https://website-files.dayarathna.me/rcsl/common/placeholder.png"
                                    alt="Address"
                                    width={32}
                                    height={32}
                                    className="mt-0.5 h-auto w-8 shrink-0 object-contain"
                                />
                                <a
                                    href="https://maps.app.goo.gl/onVywz4Zwy34Ld5m9?g_st=iw"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-w-0 text-black transition-colors hover:text-gray-600"
                                >
                                    <p className="break-words !font-medium">{t('address')}</p>
                                </a>
                            </div>

                            <div className="flex min-w-0 w-full items-start gap-[0.625rem]">
                                <img
                                    src="https://website-files.dayarathna.me/rcsl/common/telephone.png"
                                    alt="Telephone"
                                    width={32}
                                    height={32}
                                    className="mt-0.5 h-auto w-8 shrink-0 object-contain"
                                />
                                <a
                                    href="tel:+94702227219"
                                    className="min-w-0 text-black transition-colors hover:text-gray-600"
                                >
                                    <p className="!font-medium">+94 70 222 7219</p>
                                </a>
                            </div>

                            <div className="flex min-w-0 w-full items-start gap-[0.625rem]">
                                <img
                                    src="https://website-files.dayarathna.me/rcsl/common/email.png"
                                    alt="Email"
                                    width={32}
                                    height={32}
                                    className="mt-0.5 h-auto w-8 shrink-0 object-contain"
                                />
                                <a
                                    href="mailto:reservation@rentalcarssrilanka.com"
                                    className="min-w-0 break-all text-black transition-colors hover:text-gray-600"
                                >
                                    <p className="!font-medium">reservation@rentalcarssrilanka.com</p>
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-[1.5625rem] sm:col-span-1 lg:col-span-2 lg:row-span-1 lg:p-[0.625rem]">
                        <p className="!text-[1.25rem] !font-medium text-[#6B6B6B]">{t('main_page.title')}</p>
                        <div className="flex flex-col items-start gap-[0.625rem]">
                            <a href="/" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.home')}</p></a>
                            <a href="/reserve" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.reservation')}</p></a>
                            <a href="/about" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.about')}</p></a>
                            <a href="/blogs" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.blogs')}</p></a>
                            <a href="/contact/work-with-us" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.work_with_us')}</p></a>
                            <a href="/contact" className="text-black transition-colors hover:text-gray-600"><p className="!text-[1.25rem] !font-medium">{t('main_page.contact')}</p></a>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col gap-[1.5625rem] sm:col-span-1 lg:col-span-2 lg:row-span-1 lg:p-[0.625rem]">
                        <p className="!text-[1.25rem] !font-medium text-[#6B6B6B]">{t('legal_documents.title')}</p>
                        <div className="flex flex-col items-start gap-[0.625rem]">
                            <a className="text-black transition-colors hover:text-gray-600" href="/legal/terms"><p className="!text-[1.25rem] !font-medium">{t('legal_documents.legal_info')}</p></a>
                            <a className="text-black transition-colors hover:text-gray-600" href="/legal/privacy-policy"><p className="!text-[1.25rem] !font-medium">{t('legal_documents.privacy_policy')}</p></a>
                            <a className="text-black transition-colors hover:text-gray-600" href="/legal/deposit-policy"><p className="!text-[1.25rem] !font-medium">{t('legal_documents.deposit_policy')}</p></a>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-2 border-t border-black/10 pt-5 text-center sm:col-span-2 lg:col-span-8 lg:row-start-2 lg:mt-12 lg:pt-5">
                        <p className="!font-medium text-black">© {year} Rentalcars Sri Lanka</p>
                        <div className="hidden h-5 w-[2px] bg-black sm:block"></div>
                        <a href="/legal/cookie-policy" className="text-black transition-colors hover:text-gray-600"><p className="!font-medium">{t('cookies_policy')}</p></a>
                        <div className="hidden h-5 w-[2px] bg-black sm:block"></div>
                        <a href="/contact" className="text-black transition-colors hover:text-gray-600"><p className="!font-medium">{t('contact_us')}</p></a>
                    </div>
                </div>
            </div>
        </div>
    );
}
