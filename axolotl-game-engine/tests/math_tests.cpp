#include "axolotl_game_engine.h"
#include <cassert>
#include <cmath>
static bool near(float a,float b,float e=1.0e-4f){
    return std::fabs(a-b)<=e;
}
int main(){
    axolotl_vec3 a{
        1,2,3
    }
    ,b{
        4,5,6
    }
    ,s=axolotl_vec3_add(a,b);
    assert(near(s.x,5)&&near(s.y,7)&&near(s.z,9));
    axolotl_vec3 c=axolotl_vec3_cross(a,b);
    assert(near(c.x,-3)&&near(c.y,6)&&near(c.z,-3));
    assert(near(axolotl_vec3_dot(a,b),32));
    axolotl_vec3 n=axolotl_vec3_normalize({
        0,3,4
    }
    );
    assert(near(n.y,.6f)&&near(n.z,.8f));
    axolotl_quat q=axolotl_quat_from_axis_angle({
        0,1,0
    }
    ,1.57079632679f);
    axolotl_vec3 rotated=axolotl_quat_rotate_vec3(q,{
        0,0,1
    }
    );
    assert(near(rotated.x,1)&&near(rotated.z,0));
    axolotl_mat4 rotation_matrix=axolotl_mat4_from_quat(q);
    axolotl_vec3 matrix_rotated=axolotl_mat4_transform_point(rotation_matrix,{
        0,0,1
    }
    );
    assert(near(matrix_rotated.x,1)&&near(matrix_rotated.z,0));
    axolotl_mat4 view=axolotl_mat4_look_at({
        0,0,5
    }
    ,{
        0,0,0
    }
    ,{
        0,1,0
    }
    );
    axolotl_vec3 camera_origin=axolotl_mat4_transform_point(view,{
        0,0,5
    }
    );
    assert(near(camera_origin.x,0)&&near(camera_origin.y,0)&&near(camera_origin.z,0));
    axolotl_mat4 identity=axolotl_mat4_identity();
    axolotl_vec3 p=axolotl_mat4_transform_point(identity,{
        2,3,4
    }
    );
    assert(near(p.x,2)&&near(p.y,3)&&near(p.z,4));
    axolotl_mat4 translation=axolotl_mat4_translation({
        5,6,7
    }
    );
    axolotl_vec3 moved=axolotl_mat4_transform_point(translation,{
        1,2,3
    }
    );
    assert(near(moved.x,6)&&near(moved.y,8)&&near(moved.z,10));
    axolotl_mat4 scaled=axolotl_mat4_scale({
        2,3,4
    }
    );
    axolotl_vec3 stretched=axolotl_mat4_transform_point(scaled,{
        1,1,1
    }
    );
    assert(near(stretched.x,2)&&near(stretched.y,3)&&near(stretched.z,4));
    axolotl_mat4 projection=axolotl_mat4_perspective(1.0f,16.0f/9.0f,0.1f,100.0f);
    assert(projection.m[0]>0&&projection.m[5]>0&&near(projection.m[11],-1));
    axolotl_mat4 product=axolotl_mat4_multiply(identity,identity);
    assert(near(product.m[0],1)&&near(product.m[5],1)&&near(product.m[10],1));
    axolotl_fixed_clock clock{
    }
    ;
    assert(axolotl_fixed_clock_init(&clock,60,4));
    assert(axolotl_fixed_clock_advance(&clock,1.0/120.0)==0);
    assert(axolotl_fixed_clock_advance(&clock,1.0/120.0)==1);
    assert(axolotl_fixed_clock_advance(&clock,1.0/30.0)==2);
    assert(axolotl_fixed_clock_advance(&clock,1.0)==4);
    assert(axolotl_fixed_clock_alpha(&clock)>=0&&axolotl_fixed_clock_alpha(&clock)<=1);
    assert(!axolotl_fixed_clock_init(&clock,0,4));
    // The dependency-free backend must simulate bodies even when Jolt is absent.
    axolotl_engine_config config=axolotl_engine_default_config();
    config.gravity={
        0,-9.81f,0
    }
    ;
    config.fixed_hz=60;
    config.max_substeps=8;
    axolotl_engine *engine=axolotl_engine_create(&config);
    assert(engine);
    // Populate a sparse scene: the broad phase should reject these distant bodies
    // without running narrow-phase collision resolution for every possible pair.
    for(uint32_t i=0;i<128;++i){
        const float x=1000.0f+static_cast<float>(i)*4.0f;
        assert(axolotl_engine_add_body(engine,AXOLOTL_ENGINE_BOX,{x,100,0},{1,1,1},1.0f,false)!=0);
    }
    const uint32_t floor=axolotl_engine_add_body(engine,AXOLOTL_ENGINE_BOX,{
        0,-1,0
    }
    ,{
        20,1,20
    }
    ,0,true);
    const uint32_t ball=axolotl_engine_add_body(engine,AXOLOTL_ENGINE_SPHERE,{
        0,4,0
    }
    ,{
        0.5f,0,0
    }
    ,1,false);
    assert(floor!=0&&ball!=0);
    assert(axolotl_engine_set_velocity(engine,ball,{
        0,0,0
    }
    ));
    for(int i=0;i<180;++i)axolotl_engine_step(engine,1.0/60.0);
    axolotl_vec3 settled{
    }
    ;
    assert(axolotl_engine_get_position(engine,ball,&settled));
    assert(settled.y>0.0f&&settled.y<1.5f);
    assert(!axolotl_engine_set_velocity(engine,floor,{
        0,1,0
    }
    ));
    axolotl_engine_destroy(engine);
    return 0;
}
