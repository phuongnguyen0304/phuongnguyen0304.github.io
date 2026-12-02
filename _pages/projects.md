---
layout: page
title: research
permalink: /projects/
description: Key research topics that I have completed and continue to pursue.
nav: true
nav_order: 1
horizontal: false
---

My research focuses on the development of innovative construction materials with enhanced mechanical performance, self-healing capability, and sustainability. It also incorporates advanced analytical and optimization frameworks, from statistical robust design to interpretable machine learning, to evaluate and optimize material design. Select a topic below for details and related publications.

<!-- pages/projects.md -->
<div class="projects">
{% assign sorted_projects = site.projects | sort: "importance" %}
{% if page.horizontal %}
  <div class="container">
    <div class="row row-cols-1 row-cols-md-2">
    {% for project in sorted_projects %}
      {% include projects_horizontal.liquid %}
    {% endfor %}
    </div>
  </div>
{% else %}
  <div class="row row-cols-1 row-cols-md-2">
    {% for project in sorted_projects %}
      {% include projects.liquid %}
    {% endfor %}
  </div>
{% endif %}
</div>
