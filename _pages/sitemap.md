---
layout: archive
title: "Sitemap"
permalink: /sitemap/
author_profile: true
---

All the pages on this site. There is also an [XML version](/sitemap.xml) for search engines.

{% assign all_pages = site.html_pages | where_exp: "p", "p.title" | where_exp: "p", "p.sitemap != false" | sort: "title" %}

## Main pages

<ul>
{% for p in all_pages %}{% unless p.url contains "/research/" or p.url contains "/tutorials/" or p.url == page.url %}
  <li><a href="{{ p.url | relative_url }}">{% if p.url == "/" %}Home{% else %}{{ p.title }}{% endif %}</a></li>
{% endunless %}{% endfor %}
</ul>

## Research themes

<ul>
{% for p in all_pages %}{% if p.url contains "/research/" %}
  <li><a href="{{ p.url | relative_url }}">{{ p.title }}</a></li>
{% endif %}{% endfor %}
</ul>

## Publication lists

<ul>
{% for p in site.publications %}{% if p.permalink %}
  <li><a href="{{ p.url | relative_url }}">{{ p.title }}</a></li>
{% endif %}{% endfor %}
</ul>

## Interactive tutorials

<ul>
{% for p in all_pages %}{% if p.url contains "/tutorials/" %}
  <li><a href="{{ p.url | relative_url }}">{{ p.title }}</a></li>
{% endif %}{% endfor %}
</ul>

## Interactive demos

<ul>
  <li><a href="/demos/air-traffic-flow-management/">Dynamic air traffic flow management</a></li>
  <li><a href="/demos/traffic-signal-control/">Real-time traffic signal control</a></li>
  <li><a href="/demos/ambulance-dispatch/">Wellington ambulance dispatch</a></li>
</ul>
