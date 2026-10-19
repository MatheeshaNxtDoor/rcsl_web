import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";
import SettingsPage from "@/components/sections/Account/Settings/SettingsPage";

export default async function Settings() {

    return (

        <>
            <Header variant="black" />
            <SettingsPage />
            <Footer />
        </>

    )
}
