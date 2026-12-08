import {
  pgTable,
  pgSchema,
  uuid,
  text,
  timestamp,
  date,
  jsonb,
  boolean,
  numeric,
  integer,
  time,
} from "drizzle-orm/pg-core";


export type LocalizedText = {
  en: string;
  fr?: string;
  ru?: string;
  de?: string;
  tr?: string;
  zh?: string;
  hi?: string;
  ja?: string;
  it?: string;
  pl?: string;
  [key: string]: string | undefined;
};


const neonAuth = pgSchema('neon_auth');

export const neonAuthUsers = neonAuth.table('user', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull(),
  role: text('role').notNull(),
});

export const customerProfiles = pgTable("customer_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),

  authUserId: text("auth_user_id").notNull().unique(),
  hq_id: numeric("hq_id"),

  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),

  dateOfBirth: date("date_of_birth", {
    mode: "string",
  }).notNull(),

  phone: text("phone").notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

});



export const billingAddresses = pgTable("billing_addresses", {
  id: uuid("id").defaultRandom().primaryKey(),

  customerId: uuid("user_id").notNull().references(() => customerProfiles.id),

  country: text("country").notNull(),
  address: text("address").notNull(),
  addressSecondary: text("address_secondary"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zip: text("zip").notNull(),
  companyName: text("company_name"),
  hqId: text("hq_id"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

});

export const offers = pgTable("offers", {
  id: uuid("id").defaultRandom().primaryKey(),

  offerTitle: jsonb("offer_title")
    .$type<LocalizedText>()
    .notNull(),
  offerDescription: jsonb("offer_description")
    .$type<LocalizedText>()
    .notNull(),

  offerEyebrowTag: jsonb("offer_eyebrow_tag")
    .$type<LocalizedText>()
    .notNull(),

  offerShortDescription: jsonb("offer_short_description")
    .$type<LocalizedText>()
    .notNull(),

  offerValue: text("offer_value"),

  bannerImage: text("banner_image"),

  externalLink: text("external_link"),

  featured: boolean("featured"),
  fromMenu: boolean("from_menu").default(false),

  order: numeric("order").unique().notNull(),

  startDate: timestamp("start_date")
    .defaultNow()
    .notNull(),

  endDate: timestamp("end_date"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),


});

export const faqs = pgTable("faqs", {
  id: uuid("id").defaultRandom().primaryKey(),
  faqTitle: jsonb("faq_title")
    .$type<LocalizedText>()
    .notNull(),
  faqDescription: jsonb("faq_description")
    .$type<LocalizedText>()
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),
})

export const blogs = pgTable("blogs", {

  id: uuid("id").defaultRandom().primaryKey(),

  blogTitle: jsonb("blog_title")
    .$type<LocalizedText>()
    .notNull(),
  blogDescription: jsonb("blog_description")
    .$type<LocalizedText>()
    .notNull(),

  blogSlug: text("blog_slug").notNull(),

  blogShortDescription: jsonb("blog_short_description")
    .$type<LocalizedText>()
    .notNull(),
  category: text("category"),

  hidden: boolean("hidden").default(false),

  scheduledFor: timestamp("scheduled_for"),

  bannerImage: text("banner_image"),

  ctaLink: text("cta_link"),
  ctaButtonText: jsonb("cta_button_text")
    .$type<LocalizedText>()
    .notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),


})

export const savedCarts = pgTable("saved_carts", {
  id: uuid("id").defaultRandom().primaryKey(),

  customerId: uuid("user_id").references(() => customerProfiles.id),

  pickUpDate: date("pick_up_date").notNull(),
  pickUpTime: time("pick_up_time").notNull(),

  returnDate: date("return_date").notNull(),
  returnTime: time("return_time").notNull(),

  pickUpLocation: integer("pick_up_location").notNull(),
  returnLocation: integer("return_location").notNull(),

  brandId: integer("brand_id").notNull(),
  vehicleClassId: integer("vehicle_class_id").notNull(),

  couponCode: text("coupon_code"),
  manualDiscount: numeric("manual_discount"),
  manualDiscountIsPercentage: boolean("manual_discount_is_percentae").default(false),

  limitedMileage: boolean("limited_mileage").default(false),

  flightNumber: text("flight_number"),

  transactionId: uuid("transaction_id").references(() => transactions.id),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

})


export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  // HQ transaction uuids are not RFC UUIDs (they contain non-hex chars),
  // so this must stay text.
  hqTransId: text("hq_trans_id").notNull(),
  partialPayment: boolean("partial_payment").default(false),
  currency: text("currency").notNull().default("USD"),
  amount: text("amount").notNull(),

  paymentLink: text("payment_link").notNull(),

  status: text("status").notNull().default("pending"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),



})

export const cartAdditionalCharges = pgTable("cart_additional_charges", {
  id: uuid("id").defaultRandom().primaryKey(),

  cartId: uuid("cart_id")
    .notNull()
    .references(() => savedCarts.id),

  additionalChargeId: integer("additional_charge_id")
    .notNull(),

  quantity: integer("quantity")
    .notNull()
    .default(1),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),

  cartId: uuid("cart_id")
    .notNull()
    .references(() => savedCarts.id),

  hq_id: numeric("hq_id"),

  status: text("status").default("draft"),

  billingAddress: uuid("billing_address_id").references(() => billingAddresses.id),

  platform: text("platform").notNull().default("rcsl_web"),

  bookingSeq: integer("booking_seq").generatedAlwaysAsIdentity(),

  bookingNumber: text("booking_number"),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

})

export const onlineCheckIns = pgTable("online_check_ins", {
  id: uuid("id").defaultRandom().primaryKey(),

  bookingId: uuid("booking_id").references(() => bookings.id),

  status: text("status").default("pending").notNull(),

  createdAt: timestamp("created_at")
    .defaultNow()
    .notNull(),

})

export const onlineCheckInDocuments = pgTable("online_check_in_documents", {
  id: uuid("id").defaultRandom().primaryKey(),

  onlineCheckInId: uuid("online_check_in_id").references(() => onlineCheckIns.id),

  documentType: text("document_type").notNull(),

  hqId: numeric("hq_id"),

  publicLink: text("public_link"),

  status: text("status").default("pending").notNull(),
  rejectedReason: text("rejected_reason"),
  approvedAt: timestamp("approved_at"),
  rejectedAt: timestamp("rejected_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),

})

export const packages = pgTable("packages", {
  id: uuid("id").defaultRandom().primaryKey(),

  packageKey: text("package_key").notNull(),
  packageId: numeric("package_id").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow(),


})

export const packageFeatures = pgTable("package_feature", {
  id: uuid("id").defaultRandom().primaryKey(),

  featureName: text("feature_name").notNull(),

  featureDescription: jsonb("feature_desciption")
    .$type<LocalizedText>()
    .notNull(),

  packageId: uuid("package_id").references(() => packages.id),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})


export const whitelistPackageCategories = pgTable("whitelisted_packages", {
  id: uuid("id").defaultRandom().primaryKey(),

  categoryId: numeric("category_id").notNull(),
  whitelistInactive: boolean("whitelist_inactive").default(false),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()
})

export const contactSubmissions = pgTable("contact_submission", {
  id: uuid("id").defaultRandom().primaryKey(),

  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  bookingReference: text("booking_reference"),
  subject: text("subject"),
  message: text("message").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})


export const workWithUsSubmissions = pgTable("work_with_us_submissions", {

  id: uuid("id").defaultRandom().primaryKey(),

  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  companyType: text("company_type").notNull().default("Induvidual"),
  companyName: text("company_name"),
  website: text("website"),
  message: text("message").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})

export const quotationRequests = pgTable("quotation_requests", {

  id: uuid("id").defaultRandom().primaryKey(),

  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  companyName: text("company_name"),
  position: text("position"),
  phone: text("phone"),
  message: text("message").notNull(),



  averageNumOfRents: text("average_num_of_rentals").notNull().default("1_to_4"),
  averageRentDuration: text("average_rent_duration").notNull().default("1_to_4"),
  whatTypeOfVehicles: text("type_of_vehicles").notNull().default("city_cars"),
  employees: text("employees").notNull().default("1_to_20"),
  rentalType: text("rental_type").notNull().default("with_driver"),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})

export const reservatonsCancellations = pgTable("reservation_cancellations", {
  id: uuid("id").defaultRandom().primaryKey(),

  bookingId: uuid("booking_id").references(() => bookings.id),

  policyId: uuid("policy_id").references(() => cnacellationPolicies.id),

  cancellationReason: text("cancellation_reason").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})

export const reservationModifications = pgTable("reservation_modifications", {
  id: uuid("id").defaultRandom().primaryKey(),

  bookingId: uuid("booking_id").references(() => bookings.id),

  pickUpTime: time("pick_up_time").notNull(),
  returnTime: time("return_time").notNull(),

  pickUpDate: date("pick_up_date").notNull(),
  returnDate: date("return_date").notNull(),

  pickUpLocation: integer("pick_up_location").notNull(),
  returnLocation: integer("return_location").notNull(),

  vehicleId: integer("vehicle_id").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})

export const reservationAdditionalCharges = pgTable("reservation_additional_charges", {
  id: uuid("id").defaultRandom().primaryKey(),

  reservationModificationId: uuid("reservation_modification_id").references(() => reservationModifications.id),

  additionalChargeId: integer("additional_charge_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  addOrRemove: text("add_or_remove").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()
})


export const claimAccount = pgTable("claim_account", {
  id: uuid("id").defaultRandom().primaryKey(),

  neonAuthUserId: text("neon_auth_user_id").notNull(),

  resetToken: text("reset_token").notNull(),
  email: text("email").notNull(),


  status: text("status").notNull().default("pending"),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})


export const cnacellationPolicies = pgTable("cancellation_policy", {
  id: uuid("id").defaultRandom().primaryKey(),

  planKey: text("plan_key").notNull(),
  cancellationBefore: numeric("cancellation_before").notNull(),
  lateCancellationRefund: numeric("late_cancellation_refund").notNull(),

  createdAt: timestamp("created_at")
    .notNull()
    .defaultNow()

})
