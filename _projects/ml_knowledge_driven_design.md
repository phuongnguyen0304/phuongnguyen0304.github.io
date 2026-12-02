---
layout: page
title: Knowledge-driven design with interpretable machine learning
description: An interpretable machine-learning framework for the multi-objective, sustainable mix design of fiber-reinforced cementitious composites.
img: assets/img/research/ml_framework.png
importance: 2
related_publications: true
---

**Motivation.** The performance of fiber-reinforced cementitious composites depends on many interacting variables, including binder composition, water-to-binder ratio, aggregate, and fiber type and content. Trial-and-error mix design is therefore slow, costly, and material-intensive, and purely black-box predictive models offer little physical insight to the designer.

**Approach.** This research builds a **knowledge-driven design framework** that couples machine-learning models with model-interpretation techniques. A database of mixture proportions is linked to the key mechanical properties of the composites, namely **compressive strength (CS), tensile strength (TS), and tensile strain capacity (TSC)**. Several regression models are trained and compared; their predictions are then interpreted to quantify how each design variable governs performance, and the resulting knowledge is used to search for **optimal mixtures that balance mechanical performance and sustainability**. The optimal mixtures are subsequently fabricated and tested to verify the robustness and reliability of the framework experimentally.

**Outputs.** The framework was presented at the Asia-Korea Conference (AKC) in Sydney, Australia {% cite nguyen2024knowledge %}.

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/research/ml_framework.png" title="Framework workflow" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Schematic workflow of the knowledge-driven design framework.
</div>
