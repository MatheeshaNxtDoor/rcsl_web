import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";
import ProfilePage from "@/components/sections/Account/Profile/ProfilePage";

export default async function AccountProfile() {
    return (
        <>
            <Header variant="black" />
            <ProfilePage />
            <Footer />
        </>
    )
}