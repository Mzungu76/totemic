# Figura: chi vince una Luna in funzione delle Magie (dal solutore esatto, results/lap_tables_T6.txt)
import os, re
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
B = os.path.dirname(os.path.abspath(__file__))
txt = open(os.path.join(B, '..', 'results', 'lap_tables_T6.txt')).read()
plt.rcParams.update({'font.size': 9, 'figure.dpi': 150})
fig, axs = plt.subplots(1, 3, figsize=(9, 3.3))
for ax, n in zip(axs, (4, 5, 6)):
    blk = txt.split(f'LUNA SINGOLA n={n}:')[1].split('LUNA SINGOLA')[0]
    rows = [r.split(':')[1].split() for r in blk.strip().split('\n')[1:8]]
    for a, row in enumerate(rows):
        for b, c in enumerate(row):
            ax.add_patch(plt.Rectangle((b, a), 0.94, 0.94, color='#257de0' if c == 'W' else '#f47230'))
    ax.set_xlim(-0.1, 7); ax.set_ylim(7, -0.1)
    ax.set_xticks([i + 0.47 for i in range(7)]); ax.set_xticklabels(range(7))
    ax.set_yticks([i + 0.47 for i in range(7)]); ax.set_yticklabels(range(7))
    ax.tick_params(length=0, colors='#666666')
    for s in ax.spines.values(): s.set_visible(False)
    ax.set_title(f'{n} teste', fontsize=10)
    ax.set_xlabel('Magie dell\'altro')
    if n == 4: ax.set_ylabel('Magie di chi inizia la Luna')
fig.legend(handles=[Patch(color='#257de0', label='vince chi inizia la Luna'), Patch(color='#f47230', label='vince l\'altro')], loc='lower center',
           ncol=2, frameon=False, bbox_to_anchor=(0.5, -0.01))
fig.suptitle('Una Luna con gioco perfetto: chi la vince dipende solo dalle Magie (calcolo esatto)', x=0.01, ha='left', fontsize=10)
fig.tight_layout(rect=(0, 0.06, 1, 1))
fig.savefig(os.path.join(B, '..', '..', 'reports', 'figures', 'fig_lune_magie.png'))
print('ok')
