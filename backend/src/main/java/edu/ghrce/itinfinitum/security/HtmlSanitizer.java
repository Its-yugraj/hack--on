package edu.ghrce.itinfinitum.security;

import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;
import org.springframework.stereotype.Component;

@Component
public class HtmlSanitizer {
    private static final Safelist RICH_TEXT_SAFELIST = Safelist.relaxed()
            .addAttributes(":all", "class")
            .addProtocols("a", "href", "http", "https", "mailto");

    public String sanitizeRichHtml(String rawHtml) {
        if (rawHtml == null) return null;
        return Jsoup.clean(rawHtml, RICH_TEXT_SAFELIST);
    }

    public String stripAllHtml(String rawText) {
        if (rawText == null) return null;
        return Jsoup.clean(rawText, Safelist.none()).trim();
    }
}
