import GradientImage from "@/components/common/GradientImage";
import OnlineCheckInForm from "@/components/sections/Booking/LogOnlineCheckin";
import { getTranslations } from "next-intl/server";

export default async function LogOnlineCheckin() {

    const t = await getTranslations('');

    return (
        <div className="section relative overflow-hidden">
            <div className="relative z-10 flex h-screen w-full flex-row items-center justify-center gap-[1.5625rem]">
                <GradientImage
                    src="/images/otherimgs/ella.jpg"
                    alt="9 Arch Bridge Ella Sri Lanka"
                    direction="bottom"
                    priority
                    className="flex flex-col items-left justify-bottom"
                >
                    <div className="flex flex-col items-left justify-end p-[4.6875rem] max-w-[22.625rem] h-full">
                        <p className="text-white !text-[1.5625rem] relative">9 Arch Bridge Ella, Sri Lanka</p>
                    </div>
                </GradientImage>
                <div className="max-w-[45.25rem] w-full flex flex-col justify-center items-center">
                    <OnlineCheckInForm />
                </div>
            </div>
        </div>
    )
}
