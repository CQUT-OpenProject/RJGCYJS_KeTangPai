package com.xinke.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.xinke.auth.entity.User;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserMapper extends BaseMapper<User> {
}

