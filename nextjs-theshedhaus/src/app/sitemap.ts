import { MetadataRoute } from "next";
import {
  getAllCategories,
  getAllServiceAreas,
  getAllServiceCounties,
  getProductsByCategory,
} from "@/lib/sanity/content";
import { getPrimaryCategory } from "@/lib/sanity/categories";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    "https://theshedhaus.com";
  const baseUrl = /^https?:\/\//i.test(configuredUrl)
    ? configuredUrl.replace(/\/$/, "")
    : `https://${configuredUrl.replace(/\/$/, "")}`;

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/configuration`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/faq/`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/signature-styles`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/areas-served`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/request-a-quote`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.8,
    },
  ];

  // Dynamic product/category pages
  try {
    const [categories, counties, serviceAreas] = await Promise.all([
      getAllCategories(),
      getAllServiceCounties(),
      getAllServiceAreas(),
    ]);

    if (!categories || categories.length === 0) {
      const locationPages: MetadataRoute.Sitemap = [
        ...(counties || []).map((county) => ({
          url: `${baseUrl}/areas-served/${county.seo.slug.current}`,
          lastModified: new Date(),
          changeFrequency: "monthly" as const,
          priority: 0.75,
        })),
        ...(serviceAreas || []).flatMap((area) => {
          const countySlug = area.county?.seo?.slug?.current;
          const locationSlug = area.seo?.slug?.current;
          if (!countySlug || !locationSlug) return [];
          return [
            {
              url: `${baseUrl}/areas-served/${countySlug}/${locationSlug}`,
              lastModified: new Date(),
              changeFrequency: "monthly" as const,
              priority: 0.7,
            },
          ];
        }),
      ];
      return [...staticPages, ...locationPages];
    }

    const dynamicPages: MetadataRoute.Sitemap = [];

    for (const category of categories) {
      // Add category page
      dynamicPages.push({
        url: `${baseUrl}/signature-styles/${category.slug.current}`,
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.85,
      });

      // Add products for this category
      const products = await getProductsByCategory(category.slug.current);

      if (products && products.length > 0) {
        for (const product of products) {
          // Option B: Use only the first category to avoid duplicate product URLs
          const firstCategory = getPrimaryCategory(product.category);

          // Only add product if it belongs to current category (avoid duplicates)
          if (firstCategory === category.slug.current) {
            dynamicPages.push({
              url: `${baseUrl}/signature-styles/${category.slug.current}/${product.seo.slug.current}`,
              lastModified: new Date(),
              changeFrequency: "monthly",
              priority: 0.8,
            });
          }
        }
      }
    }

    const locationPages: MetadataRoute.Sitemap = [
      ...(counties || []).map((county) => ({
        url: `${baseUrl}/areas-served/${county.seo.slug.current}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.75,
      })),
      ...(serviceAreas || []).flatMap((area) => {
        const countySlug = area.county?.seo?.slug?.current;
        const locationSlug = area.seo?.slug?.current;
        if (!countySlug || !locationSlug) return [];
        return [
          {
            url: `${baseUrl}/areas-served/${countySlug}/${locationSlug}`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.7,
          },
        ];
      }),
    ];

    return [...staticPages, ...dynamicPages, ...locationPages];
  } catch (error) {
    console.error("Error generating sitemap:", error);
    return staticPages;
  }
}
