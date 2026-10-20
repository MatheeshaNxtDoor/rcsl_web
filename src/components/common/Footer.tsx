import { getTranslations } from "next-intl/server";
import Image from "next/image";

export default async function Footer() {

    const t = await getTranslations("footer");
    const year = new Date().getFullYear();

    return (
        <div className="section relative">
            <div className="relative px-[3.125rem] pt-[3.125rem] flex flex-col justify-top items-center max-w-[90rem] w-full">
                <div className="relative grid grid-cols-8 grid-rows-3 h-[35.125rem] w-full">

                    <div className="col-span-4 row-span-2 flex flex-col justify-between items-left">


                        <div className="flex flex-col items-left gap-[0.625rem] max-w-[25rem]">
                            <h4 className=""> {t('title')}</h4>
                            <p className="!font-medium"> {t('description')} </p>
                        </div>

                        <div className="flex flex-col items-left gap-[1rem] max-w-[27rem]">

                            <div className="flex flex-row items-center gap-[0.625rem]">
                                <Image
                                    src="/images/common/placeholder.png"
                                    alt="City Car"
                                    width={32}
                                    height={32}
                                    className="w-[2rem] h-auto object-contain"
                                />
                                <a href="https://maps.app.goo.gl/onVywz4Zwy34Ld5m9?g_st=iw" target="_blank" rel="noopener noreferrer" className="text-black hover:text-gray-600 transition-colors"><p className="!font-medium"> {t('address')} </p></a>
                            </div>

                            <div className="flex flex-row items-center gap-[0.625rem]">
                                <Image
                                    src="/images/common/telephone.png"
                                    alt="City Car"
                                    width={32}
                                    height={32}
                                    className="w-[2rem] h-auto object-contain"
                                />
                                <a href="tel:+94702227219" className="text-black hover:text-gray-600 transition-colors"><p className="!font-medium"> +94 70 222 7219 </p></a>
                            </div>

                            <div className="flex flex-row items-center gap-[0.625rem]">
                                <Image
                                    src="/images/common/email.png"
                                    alt="City Car"
                                    width={32}
                                    height={32}
                                    className="w-[2rem] h-auto object-contain"
                                />
                                <a href="mailto:reservations@rentalcarssrilanka.com" className="text-black hover:text-gray-600 transition-colors"><p className="!font-medium"> reservations@rentalcarssrilanka.com </p></a>
                            </div>

                        </div>

                    </div>

                    {/* Main Page Link Block*/}
                    <div className="col-span-2 row-span-2 flex flex-col gap-[1.5625rem] p-[0.625rem]">
                        <p className="!text-[1.25rem] !font-medium text-[#6B6B6B]">{t('main_page.title')}</p>

                        <div className="flex flex-col items-left justify-top gap-[0.625rem]">


                            <a href="/" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.home')}</p>
                            </a>
                            <a href="/reserve" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.reservation')}</p>
                            </a>
                            <a href="/about" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.about')}</p>
                            </a>
                            <a href="/blogs" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.blogs')}</p>
                            </a>
                            <a href="/contact/work-with-us" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.work_with_us')}</p>
                            </a>
                            <a href="/contact" className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('main_page.contact')}</p>
                            </a>

                        </div>

                    </div>


                    {/* Legal Pages Link Block*/}
                    <div className="col-span-2 row-span-2 flex flex-col gap-[1.5625rem] p-[0.625rem]">
                        <p className="!text-[1.25rem] !font-medium text-[#6B6B6B]">{t('legal_documents.title')}</p>

                        <div className="flex flex-col items-left justify-top gap-[0.625rem]">


                            <a className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('legal_documents.legal_info')}</p>
                            </a>
                            <a className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('legal_documents.car_rental_agreement')}</p>
                            </a>
                            <a className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('legal_documents.privacy_policy')}</p>
                            </a>
                            <a className="text-black hover:text-gray-600 transition-colors">
                                <p className="!text-[1.25rem] !font-medium">{t('legal_documents.deposit_policy')}</p>
                            </a>

                        </div>

                    </div>

                    <div className="col-span-8 row-span-1 flex flex-row gap-[0.625rem] items-end justify-center">
                        <div className="flex flex-row gap-[0.625rem] items-center justify-center">
                            <p className="!font-medium text-black"> © {year} Rental Cars Sri Lanka</p>
                            <div className="w-[2px] h-[1.25rem] bg-black"></div>
                            <a className="text-black hover:text-gray-600 transition-colors"><p className="!font-medium">{t('cookies_policy')}</p></a>
                            <div className="w-[2px] h-[1.25rem] bg-black"></div>
                            <a href="/contact" className="text-black hover:text-gray-600 transition-colors"><p className="!font-medium">{t('contact_us')}</p></a>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );

}