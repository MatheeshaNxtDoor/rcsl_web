"use client";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";

import Button from "@/components/common/Button"
import FormSuccessScreen from "@/components/common/FormSuccessScreen"

type ContactFormFields = {
    fullName: string;
    email: string;
    bookingReference?: string;
    subject: string;
    message: string;
}

const EMPTY_FORM: Required<ContactFormFields> = {
    fullName: "",
    email: "",
    bookingReference: "",
    subject: "",
    message: "",
};

export default function ContactForm() {

    const t = useTranslations('')

    const [fields, setFields] = useState<Required<ContactFormFields>>(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<"success" | "error" | "">("");

    function updateField(field: keyof ContactFormFields, value: string) {
        setFields((current) => ({ ...current, [field]: value }));
    }

    async function HandleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting) return;

        setFeedback("");
        setSubmitting(true);

        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(fields),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Contact submission failed");
            }

            setFeedback("success");
            setFields(EMPTY_FORM);
        } catch (error) {
            console.error("Contact form submit failed:", error);
            setFeedback("error");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="flex flex-row gap-[1.5625rem] justify-center  min-h-[100px]">

            {feedback === "success" ? (
                <div className="min-w-[54.0625rem] w-full min-h-[100px] border border-[#D9D9D9] rounded rounded-[0.625rem] p-[1.5625rem]">
                    <FormSuccessScreen
                        title={t('contact_us_page.contact_form.received_title')}
                        description={t('contact_us_page.contact_form.success_message')}
                        buttonText={t('contact_us_page.contact_form.send_another')}
                        onReset={() => setFeedback("")}
                    />
                </div>
            ) : (
            <form
                onSubmit={HandleSubmit}
                className="min-w-[54.0625rem] w-full min-h-[100px] flex flex-col gap-[1.5625rem] p-[1.5625rem] border border-[#D9D9D9] rounded rounded-[0.625rem]">
                    <h3 className="">{t('contact_us_page.contact_form.send_message')}</h3>
                    <div className="flex flex-row gap-[1.5625rem] relative">
                        <label className="flex flex-col gap-[0.3125rem] w-full">
                            <p className="!text-[1.25rem]">{t('common.full_name')}</p>
                            <input
                                id="full-name"
                                name="full-name"
                                type="text"
                                required
                                maxLength={100}
                                autoComplete="name"
                                value={fields.fullName}
                                onChange={(event) => updateField("fullName", event.target.value)}
                                className="border border-[#D9D9D9] min-h-[2.8125rem] rounded rounded-[0.3125rem] px-[1.5rem]"
                                />
                        </label>

                        <label className="flex flex-col gap-[0.3125rem] w-full">
                            <p className="!text-[1.25rem]">{t('common.email')}</p>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                maxLength={100}
                                autoComplete="email"
                                value={fields.email}
                                onChange={(event) => updateField("email", event.target.value)}
                                className="border border-[#D9D9D9] min-h-[2.8125rem] rounded rounded-[0.3125rem] px-[1.5rem]"
                                />
                        </label>
                    </div>


                    <div className="flex flex-row gap-[1.5625rem] relative">
                        <label className="flex flex-col gap-[0.3125rem] w-full">
                            <p className="!text-[1.25rem]">{t('contact_us_page.contact_form.booking_number')}</p>
                            <input
                                id="booking-number"
                                name="booking-number"
                                type="text"
                                maxLength={100}
                                value={fields.bookingReference}
                                onChange={(event) => updateField("bookingReference", event.target.value)}
                                className="border border-[#D9D9D9] min-h-[2.8125rem] rounded rounded-[0.3125rem] px-[1.5rem]"
                                />
                        </label>
                    </div>


                    <div className="flex flex-row gap-[1.5625rem] relative">
                        <label className="flex flex-col gap-[0.3125rem] w-full">
                            <p className="!text-[1.25rem]">{t('contact_us_page.contact_form.subject')}</p>
                            <input
                                id="subject"
                                name="subject"
                                type="text"
                                maxLength={100}
                                required
                                value={fields.subject}
                                onChange={(event) => updateField("subject", event.target.value)}
                                className="border border-[#D9D9D9] min-h-[2.8125rem] rounded rounded-[0.3125rem] px-[1.5rem]"
                                />
                        </label>
                    </div>

                    <div className="flex flex-row gap-[1.5625rem] relative">
                        <label className="flex flex-col gap-[0.3125rem] w-full">
                            <p className="!text-[1.25rem]">{t('common.message')}</p>
                            <textarea
                                id="message"
                                name="message"
                                required
                                minLength={10}
                                maxLength={5000}
                                rows={6}
                                value={fields.message}
                                onChange={(event) => updateField("message", event.target.value)}
                                className="border border-[#D9D9D9] min-h-[10rem] h-[10rem] max-h-[20rem] rounded rounded-[0.3125rem] p-[1.5rem]"
                                />
                        </label>
                    </div>
                    <div className="flex flex-col gap-[0.625rem] relative">

                        <Button
                            type="submit"
                            disabled={submitting}
                            className={`w-full ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {submitting ? t('common.please_wait') : t('common.cta_send_message')}
                        </Button>

                        {feedback === "error" && (
                            <p className="!text-[0.95rem] text-[#8B0000] text-center">
                                {t('contact_us_page.contact_form.error_message')}
                            </p>
                        )}

                    </div>


            </form>
            )}

                




            <div className="w-full min-h-[100px] flex flex-col gap-[1.5625rem] relative">
                <div className="relative flex-row flex min-h-[7.8125rem] rounded rounded-[0.625rem] p-[1.5625rem] gap-[1.5625rem] border border-[#D9D9D9]">
                    
                            <div className="flex flex-row items-center gap-[0.625rem]">
                                            <Image
                                            src="/images/common/telephone.png"
                                            alt="Telephoner"
                                            width={65}
                                            height={65}
                                            className="w-[4.0625rem] h-auto object-contain"
                                            />
                            </div>
                            <div className="relative flex flex-col justify-between items-left p-[0.625rem]">
                                <p className="!text-[0.8125rem]">{t('contact_us_page.contact_options.call_us')}</p>
                                <a href="tel:+94702227219"><p className="text-black !font-medium"> +94 70 222 7219 </p></a>
                            </div>
                </div> 

                <div className="relative flex-row flex min-h-[7.8125rem] rounded rounded-[0.625rem] p-[1.5625rem] gap-[1.5625rem] border border-[#D9D9D9]">
                    
                            <div className="flex flex-row items-center gap-[0.625rem]">
                                            <Image
                                            src="/images/common/email.png"
                                            alt="Email"
                                            width={65}
                                            height={65}
                                            className="w-[4.0625rem] h-auto object-contain"
                                            />
                            </div>
                            <div className="relative flex flex-col justify-between items-left p-[0.625rem]">
                                <p className="!text-[0.8125rem]">{t('contact_us_page.contact_options.email_us')}</p>
                                <a href="mailto:reservations@rentalcarssrilanka.com"><p className="text-black !font-medium"> reservations@rentalcarssrilanka.com </p></a>
                            </div>
                </div>   

                <div className="relative flex-row flex min-h-[7.8125rem] rounded rounded-[0.625rem] p-[1.5625rem] gap-[1.5625rem] border border-[#D9D9D9]">
                    
                            <div className="flex flex-row items-center gap-[0.625rem] min-w-[4.0625rem]">
                                            <Image
                                            src="/images/common/placeholder.png"
                                            alt="Location"
                                            width={65}
                                            height={65}
                                            className="w-[4.0625rem] h-[4.0625rem]"
                                            />
                            </div>
                            <div className="relative flex flex-col gap-[0.625rem] items-left p-[0.625rem]">
                                <p className="!text-[0.8125rem]">{t('contact_us_page.contact_options.visit_us')}</p>
                                <a href="https://maps.app.goo.gl/onVywz4Zwy34Ld5m9?g_st=iw" target="_blank" rel="noopener noreferrer"><p className="text-black !font-medium"> {t('contact_us_page.contact_options.address')} </p></a>
                            </div>
                </div> 


                <div className="relative flex-row flex min-h-[7.8125rem] rounded rounded-[0.625rem] p-[1.5625rem] gap-[1.5625rem] border border-[#D9D9D9]">
                            <div className="relative flex flex-col gap-[0.625rem] items-left p-[0.625rem]">
                                <p className="!font-medium">{t('contact_us_page.contact_options.already_booked.title')}</p>
                                <p className="!text-[0.9375rem]">{t('contact_us_page.contact_options.already_booked.description')}</p>
                                <Button
                                    className="w-full"
                                >{t('contact_us_page.contact_options.already_booked.cta_button_text')}</Button>
                            </div>
                </div> 

           
            </div>


        </div>
    )

}