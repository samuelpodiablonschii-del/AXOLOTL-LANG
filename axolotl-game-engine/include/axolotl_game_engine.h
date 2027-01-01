#ifndef AXOLOTL_GAME_ENGINE_H
#define AXOLOTL_GAME_ENGINE_H
#include <stddef.h>
#include <stdint.h>
#if defined(_WIN32) && defined(AXOLOTL_GAME_ENGINE_SHARED)
# if defined(AXOLOTL_GAME_ENGINE_BUILD)
# define AXOLOTL_GAME_API __declspec(dllexport)
# else
# define AXOLOTL_GAME_API __declspec(dllimport)
# endif
#else
# define AXOLOTL_GAME_API
#endif
#ifdef __cplusplus
extern "C"{
    #endif
    typedef struct axolotl_vec2{
        float x,y;
    }
    axolotl_vec2;
    typedef struct axolotl_vec3{
        float x,y,z;
    }
    axolotl_vec3;
    typedef struct axolotl_vec4{
        float x,y,z,w;
    }
    axolotl_vec4;
    typedef struct axolotl_quat{
        float x,y,z,w;
    }
    axolotl_quat;
    /* Column-major 4x4 matrix. */
    typedef struct axolotl_mat4{
        float m[16];
    }
    axolotl_mat4;
    typedef struct axolotl_camera3d{
        axolotl_vec3 position,target,up;
        float vertical_fov_degrees;
        int orthographic;
    }
    axolotl_camera3d;
    typedef struct axolotl_fixed_clock{
        double fixed_delta,accumulator,max_frame_delta;
        uint32_t max_substeps;
    }
    axolotl_fixed_clock;
    typedef struct axolotl_engine axolotl_engine;
    typedef struct axolotl_engine_config{
        axolotl_vec3 gravity;
        double fixed_hz;
        uint32_t max_substeps,max_bodies,worker_threads;
    }
    axolotl_engine_config;
    typedef enum axolotl_engine_shape{
        AXOLOTL_ENGINE_BOX=0,AXOLOTL_ENGINE_SPHERE=1
    }
    axolotl_engine_shape;
    AXOLOTL_GAME_API axolotl_vec3 axolotl_vec3_add(axolotl_vec3 a,axolotl_vec3 b);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_vec3_sub(axolotl_vec3 a,axolotl_vec3 b);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_vec3_scale(axolotl_vec3 value,float scale);
    AXOLOTL_GAME_API float axolotl_vec3_dot(axolotl_vec3 a,axolotl_vec3 b);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_vec3_cross(axolotl_vec3 a,axolotl_vec3 b);
    AXOLOTL_GAME_API float axolotl_vec3_length(axolotl_vec3 value);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_vec3_normalize(axolotl_vec3 value);
    AXOLOTL_GAME_API axolotl_quat axolotl_quat_identity(void);
    AXOLOTL_GAME_API axolotl_quat axolotl_quat_from_axis_angle(axolotl_vec3 axis,float radians);
    AXOLOTL_GAME_API axolotl_quat axolotl_quat_multiply(axolotl_quat a,axolotl_quat b);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_quat_rotate_vec3(axolotl_quat rotation,axolotl_vec3 value);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_identity(void);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_translation(axolotl_vec3 offset);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_scale(axolotl_vec3 scale);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_from_quat(axolotl_quat rotation);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_perspective(float vertical_fov_radians,float aspect,float near_plane,float far_plane);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_look_at(axolotl_vec3 eye,axolotl_vec3 target,axolotl_vec3 up);
    AXOLOTL_GAME_API axolotl_mat4 axolotl_mat4_multiply(axolotl_mat4 a,axolotl_mat4 b);
    AXOLOTL_GAME_API axolotl_vec3 axolotl_mat4_transform_point(axolotl_mat4 matrix,axolotl_vec3 point);
    AXOLOTL_GAME_API int axolotl_fixed_clock_init(axolotl_fixed_clock*clock,double hz,uint32_t max_substeps);
    AXOLOTL_GAME_API uint32_t axolotl_fixed_clock_advance(axolotl_fixed_clock*clock,double frame_delta);
    AXOLOTL_GAME_API double axolotl_fixed_clock_alpha(const axolotl_fixed_clock*clock);
    AXOLOTL_GAME_API axolotl_engine_config axolotl_engine_default_config(void);
    AXOLOTL_GAME_API axolotl_engine*axolotl_engine_create(const axolotl_engine_config*config);
    AXOLOTL_GAME_API void axolotl_engine_destroy(axolotl_engine*engine);
    AXOLOTL_GAME_API int axolotl_engine_has_physics(const axolotl_engine*engine);
    AXOLOTL_GAME_API int axolotl_engine_has_renderer(const axolotl_engine*engine);
    AXOLOTL_GAME_API uint32_t axolotl_engine_add_body(axolotl_engine*engine,axolotl_engine_shape shape,axolotl_vec3 position,axolotl_vec3 dimensions,float mass,int is_static);
    AXOLOTL_GAME_API int axolotl_engine_set_velocity(axolotl_engine*engine,uint32_t body,axolotl_vec3 velocity);
    AXOLOTL_GAME_API int axolotl_engine_get_position(const axolotl_engine*engine,uint32_t body,axolotl_vec3*position);
    AXOLOTL_GAME_API uint32_t axolotl_engine_step(axolotl_engine*engine,double frame_delta);
    AXOLOTL_GAME_API int axolotl_engine_open_window(axolotl_engine*engine,int width,int height,const char*title);
    AXOLOTL_GAME_API void axolotl_engine_set_camera(axolotl_engine*engine,const axolotl_camera3d*camera);
    AXOLOTL_GAME_API int axolotl_engine_load_model(axolotl_engine*engine,const char*path);
    AXOLOTL_GAME_API void axolotl_engine_begin_frame(axolotl_engine*engine);
    AXOLOTL_GAME_API void axolotl_engine_draw_model(axolotl_engine*engine,int model_id,axolotl_vec3 position,axolotl_vec3 axis,float angle_degrees,float scale);
    AXOLOTL_GAME_API void axolotl_engine_end_frame(axolotl_engine*engine);
    AXOLOTL_GAME_API void axolotl_engine_close_window(axolotl_engine*engine);
    #ifdef __cplusplus
}
#endif
#endif
