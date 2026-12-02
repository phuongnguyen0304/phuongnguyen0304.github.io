---
layout: page
permalink: /publications/
title: publications
description: Journal articles and conference papers in reverse chronological order. For citation metrics, please see my <a href="https://scholar.google.com/citations?user=EqxX5rMAAAAJ&hl=en">Google Scholar</a> and <a href="https://orcid.org/0009-0003-0854-7414">ORCID</a> profiles.
nav: true
nav_order: 2
---

<!-- _pages/publications.md -->

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

<div class="publications">

<h2 class="bibliography-heading">Journal articles</h2>

{% bibliography --query @article %}

<h2 class="bibliography-heading">Conference papers</h2>

{% bibliography --query @inproceedings %}

</div>
