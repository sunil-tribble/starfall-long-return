// A wave slows and curls as it climbs the surveyed bank. Use the existing
// moving water samples for broken crests and the fixed sand for refraction.
// No extra samplers or history, so pausing and seeking freeze the same wave.
export const surf = `
  void breakOnShelf(inout vec3 water, vec2 p, float bank, float time, float sand,
                    float swell, float chop, float lace, float aa) {
    float shoal=bank+.39*(sand-.5)+.11*(swell-.5);
    float shelf=smoothstep(-.16,.89,shoal);
    float bar=smoothstep(.01,.71,shoal)*(1.-smoothstep(.56,1.11,shoal));
    // Red falls away first in the deep channels. Sunlight scatters through
    // suspended sand over the outer bar, fading at the exposed rock.
    water*=mix(vec3(.55,.62,.97),vec3(1.,1.04,1.),shelf);
    water+=vec3(.001,.009,.019)*(1.-shelf);
    water+=vec3(.003,.072,.052)*bar*(.37+1.16*swell);
    float bend=.32*(sand-.5)+.18*(swell-.5)+.11*(chop-.5);
    // Stagger the arrival along a wind bearing. Gradually compress the
    // wavelength on the inner shelf without locking the entire bay in phase.
    float front=fract(bank*(.99+.63*bank)+bend+dot(p,vec2(.13,-.084))-.214*time)-.5;
    float width=.027+min(.045,aa);
    float curl=1.-smoothstep(.004,width,abs(front));
    float tail=(1.-smoothstep(.02,.19,abs(front+.064)))*lace;
    float broken=smoothstep(.31,.68,.47*swell+.32*chop+.21*lace);
    float foam=(.55*curl+.34*tail)*broken*bar*smoothstep(.12,.52,bank);
    water+=vec3(.48,.60,.54)*foam*(1.-smoothstep(.036,.093,aa));
  }
`;
