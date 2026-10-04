import { getTranslations } from "next-intl/server";
import Image from "next/image";

export default async function Email() {
    const t = await getTranslations('')

    

    return (
        <div className="w-fit-content h-fit-content flex flex-col justify-center items-top relative">
            <div className="flex flex-col justify-center items-center relative">
                            <Image
                              src="/images/common/logo.png"
                              alt="Rental Cars Sri Lanka Logo"
                              width={91}
                              height={63}
                              className="w-[6.6875rem] h-auto object-contain"
                            />
                            <h3 className="text-center text-black">{t("login_page.email_page.title")}</h3>
            </div>
            <div className="flex flex-col justify-center items-center relative">
            </div>
        </div>
    )
}