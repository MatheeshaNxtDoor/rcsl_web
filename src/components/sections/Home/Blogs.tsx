import { getTranslations } from "next-intl/server";

export default async function Blogs () {
    const t = await getTranslations('home_page')
    return (
        <div></div>
    )
}